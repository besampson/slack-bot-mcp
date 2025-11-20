#!/usr/bin/env node

/**
 * Slack MCP Server - HTTP/SSE Transport
 *
 * Model Context Protocol server for Slack API integration.
 * Exposes Slack operations as MCP tools for AI assistants over HTTP.
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { SSEServerTransport } from '@modelcontextprotocol/sdk/server/sse.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  Tool,
} from '@modelcontextprotocol/sdk/types.js';
import { WebClient } from '@slack/web-api';
import { config } from 'dotenv';
import express, { Request, Response, NextFunction } from 'express';
import jwt, { SignOptions } from 'jsonwebtoken';
import { db } from './database.js';

// Load environment variables
config();

// Initialize Slack client
const slackToken = process.env.SLACK_TOKEN;
if (!slackToken) {
  console.error('Error: SLACK_TOKEN environment variable is required');
  process.exit(1);
}

const slack = new WebClient(slackToken);

// JWT Configuration
const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  console.error('Error: JWT_SECRET environment variable is required');
  process.exit(1);
}

const JWT_EXPIRES_IN: string = process.env.JWT_EXPIRES_IN || '24h';

// Initialize database
await db.initialize();

// Define available tools
const TOOLS: Tool[] = [
  {
    name: 'slack_list_channels',
    description: 'List all Slack channels in the workspace. Can filter by type, exclude archived channels, and limit results.',
    inputSchema: {
      type: 'object',
      properties: {
        exclude_archived: {
          type: 'boolean',
          description: 'Exclude archived channels from results',
          default: true,
        },
        types: {
          type: 'string',
          description: 'Comma-separated list of channel types (public_channel, private_channel, mpim, im)',
          default: 'public_channel',
        },
        limit: {
          type: 'number',
          description: 'Maximum number of channels to return',
          default: 100,
        },
      },
    },
  },
  {
    name: 'slack_post_message',
    description: 'Post a message to a Slack channel or user. Supports text, blocks, and attachments.',
    inputSchema: {
      type: 'object',
      properties: {
        channel: {
          type: 'string',
          description: 'Channel ID or user ID to send message to',
        },
        text: {
          type: 'string',
          description: 'Message text content',
        },
        blocks: {
          type: 'array',
          description: 'Optional Block Kit blocks for rich formatting',
          items: {
            type: 'object',
            additionalProperties: true,
          },
        },
        thread_ts: {
          type: 'string',
          description: 'Optional thread timestamp to reply to',
        },
      },
      required: ['channel', 'text'],
    },
  },
  {
    name: 'slack_get_channel_history',
    description: 'Get message history from a Slack channel. Returns recent messages with optional pagination.',
    inputSchema: {
      type: 'object',
      properties: {
        channel: {
          type: 'string',
          description: 'Channel ID to get history from',
        },
        limit: {
          type: 'number',
          description: 'Maximum number of messages to return (default 100)',
          default: 100,
        },
        oldest: {
          type: 'string',
          description: 'Only messages after this Unix timestamp',
        },
        latest: {
          type: 'string',
          description: 'Only messages before this Unix timestamp',
        },
      },
      required: ['channel'],
    },
  },
  {
    name: 'slack_get_user_profile',
    description: 'Get a user\'s profile information including name, email, status, and avatar.',
    inputSchema: {
      type: 'object',
      properties: {
        user: {
          type: 'string',
          description: 'User ID to get profile for',
        },
      },
      required: ['user'],
    },
  },
  {
    name: 'slack_list_users',
    description: 'List all users in the Slack workspace with their profile information.',
    inputSchema: {
      type: 'object',
      properties: {
        limit: {
          type: 'number',
          description: 'Maximum number of users to return',
          default: 100,
        },
      },
    },
  },
  {
    name: 'slack_search_messages',
    description: 'Search for messages across the Slack workspace using query syntax.',
    inputSchema: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description: 'Search query (supports Slack search syntax)',
        },
        count: {
          type: 'number',
          description: 'Maximum number of results to return',
          default: 20,
        },
        sort: {
          type: 'string',
          description: 'Sort order: score or timestamp',
          enum: ['score', 'timestamp'],
          default: 'score',
        },
      },
      required: ['query'],
    },
  },
  {
    name: 'slack_add_reaction',
    description: 'Add an emoji reaction to a message.',
    inputSchema: {
      type: 'object',
      properties: {
        channel: {
          type: 'string',
          description: 'Channel ID containing the message',
        },
        timestamp: {
          type: 'string',
          description: 'Timestamp of the message to react to',
        },
        name: {
          type: 'string',
          description: 'Emoji name (without colons, e.g., "thumbsup")',
        },
      },
      required: ['channel', 'timestamp', 'name'],
    },
  },
  {
    name: 'slack_get_thread_replies',
    description: 'Get all replies to a threaded message.',
    inputSchema: {
      type: 'object',
      properties: {
        channel: {
          type: 'string',
          description: 'Channel ID containing the thread',
        },
        ts: {
          type: 'string',
          description: 'Timestamp of the parent message',
        },
        limit: {
          type: 'number',
          description: 'Maximum number of replies to return',
          default: 100,
        },
      },
      required: ['channel', 'ts'],
    },
  },
  {
    name: 'slack_update_message',
    description: 'Update an existing message in a channel.',
    inputSchema: {
      type: 'object',
      properties: {
        channel: {
          type: 'string',
          description: 'Channel ID containing the message',
        },
        ts: {
          type: 'string',
          description: 'Timestamp of the message to update',
        },
        text: {
          type: 'string',
          description: 'New message text',
        },
        blocks: {
          type: 'array',
          description: 'Optional Block Kit blocks',
          items: {
            type: 'object',
            additionalProperties: true,
          },
        },
      },
      required: ['channel', 'ts', 'text'],
    },
  },
  {
    name: 'slack_delete_message',
    description: 'Delete a message from a channel.',
    inputSchema: {
      type: 'object',
      properties: {
        channel: {
          type: 'string',
          description: 'Channel ID containing the message',
        },
        ts: {
          type: 'string',
          description: 'Timestamp of the message to delete',
        },
      },
      required: ['channel', 'ts'],
    },
  },
];

// Create Express app
const app = express();
const PORT = process.env.PORT || 3000;

// Store active transports by sessionId
const transports = new Map<string, SSEServerTransport>();

// Parse JSON bodies
app.use(express.json());

// Authentication middleware
const DISABLE_AUTH = process.env.DISABLE_AUTH === 'true';

const authenticateJWT = (req: Request, res: Response, next: NextFunction) => {
  // Skip authentication if disabled (for local development)
  if (DISABLE_AUTH) {
    console.log('⚠️  Authentication disabled - for development only!');
    next();
    return;
  }

  const authHeader = req.headers.authorization;

  if (!authHeader) {
    res.status(401).json({ error: 'No authorization header' });
    return;
  }

  const token = authHeader.startsWith('Bearer ')
    ? authHeader.substring(7)
    : authHeader;

  try {
    jwt.verify(token, JWT_SECRET!);
    next();
  } catch (error) {
    res.status(403).json({ error: 'Invalid or expired token' });
    return;
  }
};

// CORS middleware
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') {
    res.sendStatus(200);
  } else {
    next();
  }
});

// Health check endpoint
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'slack-mcp-server' });
});

// Login endpoint
app.post('/login', async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    res.status(400).json({ error: 'Username and password required' });
    return;
  }

  try {
    // Verify user credentials using database
    const user = await db.verifyPassword(username, password);
    
    if (!user) {
      res.status(401).json({ error: 'Invalid credentials' });
      return;
    }

    // Generate JWT token
    const payload = { 
      userId: user.id,
      username: user.username 
    };
    const token = jwt.sign(payload, JWT_SECRET!, { 
      expiresIn: JWT_EXPIRES_IN as any 
    });

    res.json({
      token,
      expiresIn: JWT_EXPIRES_IN,
      message: 'Login successful',
      user: {
        id: user.id,
        username: user.username,
        email: user.email
      }
    });
  } catch (error: any) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// User Management Endpoints (protected)

// List all users
app.get('/api/users', authenticateJWT, async (req, res) => {
  try {
    const includeInactive = req.query.include_inactive === 'true';
    const users = await db.listUsers(includeInactive);
    res.json({ users });
  } catch (error: any) {
    console.error('List users error:', error);
    res.status(500).json({ error: 'Failed to list users' });
  }
});

// Create new user
app.post('/api/users', authenticateJWT, async (req, res) => {
  const { username, password, email } = req.body;

  if (!username || !password) {
    res.status(400).json({ error: 'Username and password required' });
    return;
  }

  try {
    const user = await db.createUser({ username, password, email });
    res.status(201).json({
      message: 'User created successfully',
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        is_active: user.is_active,
        created_at: user.created_at
      }
    });
  } catch (error: any) {
    if (error.code === '23505') { // Unique violation
      res.status(409).json({ error: 'Username already exists' });
    } else {
      console.error('Create user error:', error);
      res.status(500).json({ error: 'Failed to create user' });
    }
  }
});

// Update user
app.patch('/api/users/:id', authenticateJWT, async (req, res) => {
  const userId = parseInt(req.params.id);
  const { email, is_active, password } = req.body;

  try {
    const user = await db.updateUser(userId, { email, is_active, password });
    
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    res.json({
      message: 'User updated successfully',
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        is_active: user.is_active,
        updated_at: user.updated_at
      }
    });
  } catch (error: any) {
    console.error('Update user error:', error);
    res.status(500).json({ error: 'Failed to update user' });
  }
});

// Deactivate user
app.post('/api/users/:id/deactivate', authenticateJWT, async (req, res) => {
  const userId = parseInt(req.params.id);

  try {
    const success = await db.deactivateUser(userId);
    
    if (!success) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    res.json({ message: 'User deactivated successfully' });
  } catch (error: any) {
    console.error('Deactivate user error:', error);
    res.status(500).json({ error: 'Failed to deactivate user' });
  }
});

// Delete user
app.delete('/api/users/:id', authenticateJWT, async (req, res) => {
  const userId = parseInt(req.params.id);

  try {
    const success = await db.deleteUser(userId);
    
    if (!success) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    res.json({ message: 'User deleted successfully' });
  } catch (error: any) {
    console.error('Delete user error:', error);
    res.status(500).json({ error: 'Failed to delete user' });
  }
});

// SSE endpoint for MCP (protected)
app.get('/sse', authenticateJWT, async (req, res) => {
  console.log('New SSE connection request received (GET)');

  // Prevent request timeout
  req.socket.setTimeout(0);
  req.socket.setNoDelay(true);
  req.socket.setKeepAlive(true);

  // Create MCP server instance for this connection
  const server = new Server(
    {
      name: 'slack-mcp-server',
      version: '1.0.0',
    },
    {
      capabilities: {
        tools: {},
      },
    }
  );

  // Handle tool listing
  server.setRequestHandler(ListToolsRequestSchema, async () => {
    return {
      tools: TOOLS,
    };
  });

  // Handle tool execution
  server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const { name, arguments: args } = request.params;

    try {
      switch (name) {
        case 'slack_list_channels': {
          const result = await slack.conversations.list({
            exclude_archived: (args?.exclude_archived as boolean) ?? true,
            types: (args?.types as string) ?? 'public_channel',
            limit: (args?.limit as number) ?? 100,
          });
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify(result, null, 2),
              },
            ],
          };
        }

        case 'slack_post_message': {
          const result = await slack.chat.postMessage({
            channel: args?.channel as string,
            text: args?.text as string,
            blocks: args?.blocks as any,
            thread_ts: args?.thread_ts as string | undefined,
          });
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify(result, null, 2),
              },
            ],
          };
        }

        case 'slack_get_channel_history': {
          const result = await slack.conversations.history({
            channel: args?.channel as string,
            limit: (args?.limit as number) ?? 100,
            oldest: args?.oldest as string | undefined,
            latest: args?.latest as string | undefined,
          });
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify(result, null, 2),
              },
            ],
          };
        }

        case 'slack_get_user_profile': {
          const result = await slack.users.profile.get({
            user: args?.user as string,
          });
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify(result, null, 2),
              },
            ],
          };
        }

        case 'slack_list_users': {
          const result = await slack.users.list({
            limit: (args?.limit as number) ?? 100,
          });
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify(result, null, 2),
              },
            ],
          };
        }

        case 'slack_search_messages': {
          const result = await slack.search.messages({
            query: args?.query as string,
            count: (args?.count as number) ?? 20,
            sort: (args?.sort as 'score' | 'timestamp') ?? 'score',
          });
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify(result, null, 2),
              },
            ],
          };
        }

        case 'slack_add_reaction': {
          const result = await slack.reactions.add({
            channel: args?.channel as string,
            timestamp: args?.timestamp as string,
            name: args?.name as string,
          });
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify(result, null, 2),
              },
            ],
          };
        }

        case 'slack_get_thread_replies': {
          const result = await slack.conversations.replies({
            channel: args?.channel as string,
            ts: args?.ts as string,
            limit: (args?.limit as number) ?? 100,
          });
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify(result, null, 2),
              },
            ],
          };
        }

        case 'slack_update_message': {
          const result = await slack.chat.update({
            channel: args?.channel as string,
            ts: args?.ts as string,
            text: args?.text as string,
            blocks: args?.blocks as any,
          });
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify(result, null, 2),
              },
            ],
          };
        }

        case 'slack_delete_message': {
          const result = await slack.chat.delete({
            channel: args?.channel as string,
            ts: args?.ts as string,
          });
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify(result, null, 2),
              },
            ],
          };
        }

        default:
          throw new Error(`Unknown tool: ${name}`);
      }
    } catch (error: any) {
      return {
        content: [
          {
            type: 'text',
            text: `Error: ${error.message}`,
          },
        ],
        isError: true,
      };
    }
  });

  // Create SSE transport (use /sse as the message endpoint)
  const transport = new SSEServerTransport('/sse', res);

  // Store transport for message routing
  transports.set(transport.sessionId, transport);
  console.log(`SSE session created: ${transport.sessionId}`);

  // Set up error handling
  transport.onerror = (error) => {
    console.error(`SSE transport error [${transport.sessionId}]:`, error);
    transports.delete(transport.sessionId);
  };

  // Set up cleanup on disconnect
  transport.onclose = () => {
    console.log(`SSE connection closed: ${transport.sessionId}`);
    transports.delete(transport.sessionId);
  };

  // Handle client disconnect
  req.on('close', () => {
    console.log(`Client disconnected: ${transport.sessionId}`);
    transports.delete(transport.sessionId);
  });

  // Handle errors
  req.on('error', (error) => {
    console.error(`Request error [${transport.sessionId}]:`, error);
    transports.delete(transport.sessionId);
  });

  res.on('error', (error) => {
    console.error(`Response error [${transport.sessionId}]:`, error);
    transports.delete(transport.sessionId);
  });

  try {
    // Connect server to transport (this automatically calls transport.start())
    await server.connect(transport);
    console.log(`SSE connection established: ${transport.sessionId}`);
  } catch (error) {
    console.error(`Failed to start SSE connection:`, error);
    transports.delete(transport.sessionId);
    if (!res.headersSent) {
      res.status(500).json({ error: 'Failed to establish SSE connection' });
    }
  }
});

// POST endpoint for MCP messages (protected)
// Handle both /message and /sse POST requests
const handlePostMessage = async (req: Request, res: Response) => {
  console.log('POST message received:', req.path);
  
  // Extract session ID from query parameter
  const sessionId = req.query.sessionId as string;

  if (!sessionId) {
    res.status(400).json({ error: 'Missing sessionId parameter' });
    return;
  }

  const transport = transports.get(sessionId);

  if (!transport) {
    res.status(404).json({ error: 'Session not found' });
    return;
  }

  // Let the transport handle the POST message
  await transport.handlePostMessage(req, res);
};

app.post('/message', authenticateJWT, handlePostMessage);
app.post('/sse', authenticateJWT, handlePostMessage);

// Start server
app.listen(PORT, () => {
  console.log(`Slack MCP Server running on http://0.0.0.0:${PORT}`);
  console.log(`SSE endpoint: http://0.0.0.0:${PORT}/sse`);
  console.log(`Message endpoint: http://0.0.0.0:${PORT}/message`);
  console.log(`Health check: http://0.0.0.0:${PORT}/health`);
});
