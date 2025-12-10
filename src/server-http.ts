#!/usr/bin/env node

/**
 * Slack & Jira MCP Server - HTTP/SSE Transport
 *
 * Model Context Protocol server for Slack and Jira API integration.
 * Exposes operations as MCP tools for AI assistants over HTTP.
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
import express from 'express';
import { createJiraClient } from './jira-client.js';

// Load environment variables
config();

// Initialize Slack client
const slackToken = process.env.SLACK_TOKEN;
if (!slackToken) {
  console.error('Error: SLACK_TOKEN environment variable is required');
  process.exit(1);
}

const slack = new WebClient(slackToken);

// Initialize Jira client (optional - only if Jira env vars are set)
let jira: ReturnType<typeof createJiraClient> | null = null;
try {
  if (process.env.JIRA_BASE_URL && process.env.JIRA_TOKEN) {
    jira = createJiraClient();
    console.error('Jira integration enabled');
  }
} catch (error) {
  console.error('Jira integration not configured');
}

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
  // Jira tools
  {
    name: 'jira_get_issue',
    description: 'Get a Jira issue by key. Returns full issue details including summary, description, status, assignee, and more.',
    inputSchema: {
      type: 'object',
      properties: {
        issueKey: {
          type: 'string',
          description: 'Issue key (e.g., "PROJ-123")',
        },
      },
      required: ['issueKey'],
    },
  },
  {
    name: 'jira_create_issue',
    description: 'Create a new Jira issue. Supports creating bugs, tasks, stories, and other issue types.',
    inputSchema: {
      type: 'object',
      properties: {
        project: {
          type: 'string',
          description: 'Project key (e.g., "PROJ")',
        },
        summary: {
          type: 'string',
          description: 'Issue summary/title',
        },
        description: {
          type: 'string',
          description: 'Issue description (optional)',
        },
        issuetype: {
          type: 'string',
          description: 'Issue type (e.g., "Bug", "Task", "Story")',
        },
        priority: {
          type: 'string',
          description: 'Priority (e.g., "High", "Medium", "Low") (optional)',
        },
        assignee: {
          type: 'string',
          description: 'Assignee account ID (optional)',
        },
        labels: {
          type: 'array',
          description: 'Array of labels (optional)',
          items: {
            type: 'string',
          },
        },
      },
      required: ['project', 'summary', 'issuetype'],
    },
  },
  {
    name: 'jira_update_issue',
    description: 'Update an existing Jira issue. Can update summary, description, priority, labels, and more.',
    inputSchema: {
      type: 'object',
      properties: {
        issueKey: {
          type: 'string',
          description: 'Issue key (e.g., "PROJ-123")',
        },
        summary: {
          type: 'string',
          description: 'New summary (optional)',
        },
        description: {
          type: 'string',
          description: 'New description (optional)',
        },
        priority: {
          type: 'string',
          description: 'New priority (optional)',
        },
        labels: {
          type: 'array',
          description: 'New labels array (optional)',
          items: {
            type: 'string',
          },
        },
      },
      required: ['issueKey'],
    },
  },
  {
    name: 'jira_delete_issue',
    description: 'Delete a Jira issue permanently.',
    inputSchema: {
      type: 'object',
      properties: {
        issueKey: {
          type: 'string',
          description: 'Issue key to delete (e.g., "PROJ-123")',
        },
      },
      required: ['issueKey'],
    },
  },
  {
    name: 'jira_get_transitions',
    description: 'Get available status transitions for an issue. Use this before transitioning to see what transitions are available.',
    inputSchema: {
      type: 'object',
      properties: {
        issueKey: {
          type: 'string',
          description: 'Issue key (e.g., "PROJ-123")',
        },
      },
      required: ['issueKey'],
    },
  },
  {
    name: 'jira_transition_issue',
    description: 'Transition an issue to a new status (e.g., move to "In Progress", "Done", "Closed"). Use jira_get_transitions to see available transitions first.',
    inputSchema: {
      type: 'object',
      properties: {
        issueKey: {
          type: 'string',
          description: 'Issue key (e.g., "PROJ-123")',
        },
        transitionId: {
          type: 'string',
          description: 'Transition ID from jira_get_transitions',
        },
        comment: {
          type: 'string',
          description: 'Optional comment to add with the transition',
        },
      },
      required: ['issueKey', 'transitionId'],
    },
  },
  {
    name: 'jira_search_issues',
    description: 'Search for issues using JQL (Jira Query Language). Supports complex queries for filtering issues.',
    inputSchema: {
      type: 'object',
      properties: {
        jql: {
          type: 'string',
          description: 'JQL query (e.g., "project = PROJ AND status = Open")',
        },
        maxResults: {
          type: 'number',
          description: 'Maximum number of results (default: 50)',
          default: 50,
        },
      },
      required: ['jql'],
    },
  },
  {
    name: 'jira_add_comment',
    description: 'Add a comment to a Jira issue.',
    inputSchema: {
      type: 'object',
      properties: {
        issueKey: {
          type: 'string',
          description: 'Issue key (e.g., "PROJ-123")',
        },
        comment: {
          type: 'string',
          description: 'Comment text',
        },
      },
      required: ['issueKey', 'comment'],
    },
  },
  {
    name: 'jira_get_projects',
    description: 'Get all Jira projects accessible to the current user.',
    inputSchema: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'jira_assign_issue',
    description: 'Assign a Jira issue to a user.',
    inputSchema: {
      type: 'object',
      properties: {
        issueKey: {
          type: 'string',
          description: 'Issue key (e.g., "PROJ-123")',
        },
        accountId: {
          type: 'string',
          description: 'User account ID',
        },
      },
      required: ['issueKey', 'accountId'],
    },
  },
];

// Create MCP server instance
const server = new Server(
  {
    name: 'slack-jira-mcp-server',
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
      // Slack tools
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

      // Jira tools
      case 'jira_get_issue': {
        if (!jira) {
          throw new Error('Jira is not configured');
        }
        const result = await jira.getIssue(args?.issueKey as string);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(result, null, 2),
            },
          ],
        };
      }

      case 'jira_create_issue': {
        if (!jira) {
          throw new Error('Jira is not configured');
        }
        const result = await jira.createIssue({
          project: args?.project as string,
          summary: args?.summary as string,
          description: args?.description as string | undefined,
          issuetype: args?.issuetype as string,
          priority: args?.priority as string | undefined,
          assignee: args?.assignee as string | undefined,
          labels: args?.labels as string[] | undefined,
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

      case 'jira_update_issue': {
        if (!jira) {
          throw new Error('Jira is not configured');
        }
        await jira.updateIssue(args?.issueKey as string, {
          summary: args?.summary as string | undefined,
          description: args?.description as string | undefined,
          priority: args?.priority as string | undefined,
          labels: args?.labels as string[] | undefined,
        });
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true }, null, 2),
            },
          ],
        };
      }

      case 'jira_delete_issue': {
        if (!jira) {
          throw new Error('Jira is not configured');
        }
        await jira.deleteIssue(args?.issueKey as string);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true }, null, 2),
            },
          ],
        };
      }

      case 'jira_get_transitions': {
        if (!jira) {
          throw new Error('Jira is not configured');
        }
        const result = await jira.getTransitions(args?.issueKey as string);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(result, null, 2),
            },
          ],
        };
      }

      case 'jira_transition_issue': {
        if (!jira) {
          throw new Error('Jira is not configured');
        }
        await jira.transitionIssue(
          args?.issueKey as string,
          args?.transitionId as string,
          args?.comment as string | undefined
        );
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true }, null, 2),
            },
          ],
        };
      }

      case 'jira_search_issues': {
        if (!jira) {
          throw new Error('Jira is not configured');
        }
        const result = await jira.searchIssues(
          args?.jql as string,
          (args?.maxResults as number) ?? 50
        );
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(result, null, 2),
            },
          ],
        };
      }

      case 'jira_add_comment': {
        if (!jira) {
          throw new Error('Jira is not configured');
        }
        await jira.addComment(args?.issueKey as string, args?.comment as string);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true }, null, 2),
            },
          ],
        };
      }

      case 'jira_get_projects': {
        if (!jira) {
          throw new Error('Jira is not configured');
        }
        const result = await jira.getProjects();
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(result, null, 2),
            },
          ],
        };
      }

      case 'jira_assign_issue': {
        if (!jira) {
          throw new Error('Jira is not configured');
        }
        await jira.assignIssue(args?.issueKey as string, args?.accountId as string);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true }, null, 2),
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

// Set up Express server
const app = express();
const PORT = process.env.PORT || 3000;

// Store active transports by session ID
const transports = new Map<string, SSEServerTransport>();

// Enable CORS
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
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    slack: !!slackToken,
    jira: !!jira,
  });
});

// SSE endpoint - must handle both GET and POST on same path
app.get('/sse', async (req, res) => {
  console.error('New SSE connection established');

  const transport = new SSEServerTransport('/sse', res);
  
  // Store transport by session ID before connecting
  transports.set(transport.sessionId, transport);
  console.error(`Transport stored with session ID: ${transport.sessionId}`);
  
  // Connect the server to the transport
  await server.connect(transport);

  // Handle client disconnect
  req.on('close', () => {
    console.error(`SSE connection closed for session: ${transport.sessionId}`);
    transports.delete(transport.sessionId);
  });
});

// POST endpoint - handles client messages
app.post('/sse', async (req, res) => {
  // Try multiple ways to get session ID
  const sessionId = 
    req.query.sessionId as string || 
    req.headers['x-session-id'] as string ||
    req.get('mcp-session-id');

  if (!sessionId) {
    console.error('No session ID provided in POST request');
    console.error('Query:', req.query);
    console.error('Headers:', req.headers);
    res.status(400).json({ error: 'Missing session ID' });
    return;
  }

  const transport = transports.get(sessionId);
  if (!transport) {
    console.error(`No transport found for session ID: ${sessionId}`);
    console.error('Available sessions:', Array.from(transports.keys()));
    res.status(404).json({ error: 'Session not found' });
    return;
  }

  try {
    await transport.handlePostMessage(req, res);
  } catch (error) {
    console.error('Error handling POST message:', error);
    if (!res.headersSent) {
      res.status(500).json({ error: 'Internal server error' });
    }
  }
});

// Start server
app.listen(PORT, () => {
  console.error(`Slack & Jira MCP Server running on http://0.0.0.0:${PORT}`);
  console.error(`Health check: http://0.0.0.0:${PORT}/health`);
  console.error(`SSE endpoint: http://0.0.0.0:${PORT}/sse`);
});
