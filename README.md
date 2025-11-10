# Slack MCP Server

A comprehensive Model Context Protocol (MCP) server for Slack integration, designed for efficient code-based execution following the patterns described in [Anthropic's MCP code execution article](https://www.anthropic.com/engineering/code-execution-with-mcp).

## Features

### Core Capabilities
- **Channel Management**: List, search, and manage Slack channels
- **Message Operations**: Send, update, delete, and search messages
- **User Management**: Get user profiles, list users, manage status
- **Search**: Advanced message search with query builder
- **Reactions**: Add and remove emoji reactions
- **File Handling**: Upload and share files
- **Thread Management**: Reply to and manage message threads
- **Workflow Automation**: Complex multi-step operations

### Advanced Features
- **Code-First Design**: Tools exposed as TypeScript modules for efficient discovery
- **Progressive Disclosure**: Load only needed tools to minimize token usage
- **Context Efficiency**: Process data in execution environment before returning
- **Privacy Preserving**: Keep sensitive data in execution environment
- **State Persistence**: Maintain state across operations
- **Batch Operations**: Execute multiple operations efficiently

## Installation

1. Clone the repository:
```bash
git clone https://github.com/yourusername/slack-mcp-server.git
cd slack-mcp-server
```

2. Install dependencies:
```bash
npm install
```

3. Configure your Slack app:
   - Go to [api.slack.com/apps](https://api.slack.com/apps)
   - Create a new app or select existing
   - Add OAuth scopes (see Required Scopes below)
   - Install app to workspace
   - Copy the Bot User OAuth Token

4. Set up environment:
```bash
cp .env.example .env
# Edit .env with your SLACK_TOKEN
```

5. Build the server:
```bash
npm run build
```

## Required Slack OAuth Scopes

Add these scopes to your Slack app under "OAuth & Permissions":

### Essential Scopes
- `channels:history` - View messages in public channels
- `channels:read` - View basic channel info
- `chat:write` - Send messages
- `users:read` - View user profiles
- `users.profile:read` - Access user profile fields

### Additional Scopes (for full functionality)
- `channels:manage` - Manage public channels
- `chat:write.customize` - Send messages with custom username/avatar
- `files:write` - Upload files
- `files:read` - Access files
- `reactions:read` - View message reactions
- `reactions:write` - Add reactions
- `search:read` - Search workspace content
- `im:history` - View direct messages
- `im:read` - View DM channel info
- `im:write` - Send direct messages
- `groups:history` - View messages in private channels
- `groups:read` - View private channel info
- `mpim:history` - View group DM messages
- `mpim:read` - View group DM info

## Usage

### As MCP Server

Run the server for MCP client connections:

```bash
npm run mcp
```

Configure your MCP client to connect to the server:

```json
{
  "mcpServers": {
    "slack": {
      "command": "node",
      "args": ["./dist/server.js"],
      "env": {
        "SLACK_TOKEN": "xoxb-your-token"
      }
    }
  }
}
```

### Code Execution Mode

The server is optimized for code execution environments. Tools are organized as a file tree:

```
servers/
└── slack/
    ├── channels/
    │   └── listChannels.ts
    ├── messages/
    │   ├── postMessage.ts
    │   └── getHistory.ts
    ├── users/
    │   └── getUser.ts
    ├── search/
    │   └── searchMessages.ts
    ├── workflows/
    │   └── automation.ts
    └── index.ts
```

#### Example: Simple Message

```typescript
import * as slack from './servers/slack';

// Send a simple message
const result = await slack.postMessage({
  channel: 'C1234567890',
  text: 'Hello from MCP!'
});

console.log(`Message sent: ${result.ts}`);
```

#### Example: Channel Discovery

```typescript
import * as slack from './servers/slack';

// Find a channel by name
const channel = await slack.getChannelByName('general');
if (channel) {
  console.log(`Found channel: ${channel.id}`);
  
  // Get recent messages
  const history = await slack.getChannelHistory({
    channel: channel.id,
    limit: 10
  });
  
  console.log(`Retrieved ${history.messages.length} messages`);
}
```

#### Example: User Search and DM

```typescript
import * as slack from './servers/slack';

// Find user by email
const user = await slack.findUserByEmail('john@example.com');
if (user) {
  // Send a DM
  await slack.postMessage({
    channel: user.id,
    text: 'Hi! I have an update for you.'
  });
}
```

#### Example: Advanced Search

```typescript
import * as slack from './servers/slack';

// Build complex search query
const query = new slack.SearchQueryBuilder()
  .text('deployment')
  .inChannel('engineering')
  .after('2024-01-01')
  .from('devops-bot');

const results = await query.execute({ 
  sort: 'timestamp',
  sort_dir: 'desc',
  count: 50 
});

console.log(`Found ${results.messages?.total || 0} messages`);
```

#### Example: Workflow Automation

```typescript
import * as slack from './servers/slack';

// Broadcast announcement to multiple channels
const broadcast = await slack.broadcastMessage(
  ['general', 'engineering', 'product'],
  '🚀 New feature released! Check out the details in #announcements',
  { onlyIfMember: true }
);

console.log(`Sent to: ${broadcast.succeeded.join(', ')}`);

// Create activity digest
const digest = await slack.createActivityDigest('C1234567890', 24, {
  includeReactions: true,
  includeThreads: true,
  topMessagesOnly: true
});

// Post digest to summary channel
await slack.postMessage({
  channel: 'C9876543210',
  text: digest
});
```

#### Example: Context-Efficient Data Processing

```typescript
import * as slack from './servers/slack';

// Process large dataset without passing through context
const channels = await slack.listChannels({ exclude_archived: false });
const activeChannels = channels.channels
  .filter(ch => !ch.is_archived && ch.num_members > 10)
  .map(ch => ({ id: ch.id, name: ch.name, members: ch.num_members }));

// Only return summary to model
console.log(`Found ${activeChannels.length} active channels with 10+ members`);
console.log('Top 5 by member count:', activeChannels.slice(0, 5));
```

## Tool Reference

### Channel Operations
- `listChannels()` - List all channels
- `getChannelByName(name)` - Find channel by name
- `getPublicChannels()` - Get public channels only
- `getMemberChannels()` - Get channels bot is member of

### Message Operations
- `postMessage(input)` - Send a message
- `getChannelHistory(input)` - Get message history
- `sendFormattedMessage()` - Send formatted message
- `sendInteractiveMessage()` - Send message with buttons
- `replyToThread()` - Reply to a thread
- `getMessagesFromUser()` - Get user's messages
- `getThreadedMessages()` - Get messages with replies
- `getRecentMessages()` - Get recent messages by time
- `searchChannelMessages()` - Search in channel

### User Operations
- `getUserProfile(input)` - Get user profile
- `listUsers()` - List all users
- `findUserByEmail(email)` - Find by email
- `findUserByDisplayName(name)` - Find by name
- `getActiveUsers()` - Get non-deleted users
- `getBotUsers()` - Get bot users
- `getAdminUsers()` - Get admin users
- `getUserStatus(userId)` - Get user status

### Search Operations
- `searchMessages(input)` - Full workspace search
- `SearchQueryBuilder` - Build complex queries
- `searchMessagesFromUser()` - Search by user
- `searchInChannel()` - Search in specific channel
- `searchRecentMessages()` - Search recent messages
- `getTrendingTopics()` - Analyze trending topics

### Workflow Operations
- `broadcastMessage()` - Send to multiple channels
- `createActivityDigest()` - Generate activity summary
- `onboardNewUser()` - Automate user onboarding
- `collectFeedback()` - Run feedback collection
- `analyzeTeamSentiment()` - Analyze team mood

## Architecture

### Token Efficiency
Following MCP code execution patterns, this server:
1. **Progressive Loading**: Tools are discovered via filesystem navigation
2. **Local Processing**: Data filtering happens in execution environment
3. **Selective Returns**: Only relevant results passed to model context
4. **Batch Operations**: Multiple operations combined efficiently

### Security
- OAuth token never exposed to model
- Sensitive data can be tokenized
- Rate limiting support
- Workspace isolation

### Performance
- Async/await for all operations
- Connection pooling for API calls
- Response caching where appropriate
- Pagination support for large datasets

## Troubleshooting

### Common Issues

1. **Authentication Error**
   - Verify Bot User OAuth Token starts with `xoxb-`
   - Check token has required scopes
   - Ensure app is installed to workspace

2. **Channel Not Found**
   - Bot must be invited to private channels
   - Use channel ID instead of name when possible
   - Check channel isn't archived

3. **Rate Limiting**
   - Implement exponential backoff
   - Use batch operations where available
   - Cache frequently accessed data

4. **Missing Permissions**
   - Review OAuth scopes in Slack app settings
   - Reinstall app after adding scopes
   - Check workspace admin restrictions

## Development

### Running in Development
```bash
npm run dev
```

### Testing
```bash
npm test
```

### Adding New Tools

1. Create new tool file in appropriate directory:
```typescript
// servers/slack/category/toolName.ts
import { callMCPTool } from '../../../client.js';

export async function toolName(input: InputType): Promise<OutputType> {
  return callMCPTool<OutputType>('slack_tool_name', input);
}
```

2. Add to server.ts TOOLS array
3. Implement handler in executeTool function
4. Export from category index

## Contributing

Contributions welcome! Please:
1. Follow existing code structure
2. Add TypeScript types for all parameters
3. Include JSDoc comments
4. Add examples to documentation
5. Test with real Slack workspace

## License

MIT

## Acknowledgments

Built following patterns from [Anthropic's MCP code execution article](https://www.anthropic.com/engineering/code-execution-with-mcp) for optimal token efficiency and tool composition.