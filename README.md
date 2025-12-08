# Slack & Jira MCP Server

A comprehensive Model Context Protocol (MCP) server for Slack and Jira API integration, designed for efficient code-based execution following the patterns described in [Anthropic's MCP code execution article](https://www.anthropic.com/engineering/code-execution-with-mcp).

## Quick Start

```bash
npm install         # Install dependencies
npm run build       # Build the project
npm start           # Start the MCP server
```

## Features

### Slack Integration
- **Channel Management**: List, search, and manage Slack channels
- **Message Operations**: Send, update, delete, and search messages
- **User Management**: Get user profiles, list users, manage status
- **Search**: Advanced message search with query builder
- **Reactions**: Add and remove emoji reactions
- **Thread Management**: Reply to and manage message threads

### Jira Integration
- **Issue Management**: Create, read, update, and delete Jira issues
- **Transitions**: Move issues between statuses (Open → In Progress → Done)
- **Search**: Use JQL (Jira Query Language) for advanced queries
- **Comments**: Add comments to issues
- **Projects**: List and manage projects
- **Assignments**: Assign issues to users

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
git clone https://github.com/yourusername/slack-jira-mcp-server.git
cd slack-jira-mcp-server
```

2. Install dependencies:
```bash
npm install
```

3. Configure environment variables:
```bash
cp .env.example .env
```

Edit `.env` with your credentials:

**For Slack:**
- Go to [api.slack.com/apps](https://api.slack.com/apps)
- Create a new app or select existing
- Add required bot token scopes (see below)
- Install app to workspace
- Copy the Bot User OAuth Token

**For Jira (Optional):**
- Go to your Jira profile: https://jiraent.cms.gov
- Navigate to Profile → Personal Access Tokens
- Create a new token
- Copy the token

4. Build the server:
```bash
npm run build
```

## Configuration

### Slack Bot Token Scopes

Add these scopes to your Slack app under "OAuth & Permissions":

**Essential:**
- `channels:history` - View messages in public channels
- `channels:read` - View basic channel info
- `chat:write` - Send messages
- `users:read` - View user profiles

**Optional (for full functionality):**
- `reactions:read`, `reactions:write` - Manage reactions
- `search:read` - Search workspace content
- `im:history`, `im:read`, `im:write` - Direct messages
- `groups:history`, `groups:read` - Private channels

### Jira Personal Access Token

See [Jira Quick Start Guide](docs/JIRA_QUICKSTART.md) for detailed setup instructions.

## Usage

### As MCP Server

Run the server for MCP client connections:

```bash
npm start
```

Configure your MCP client to connect to the server:

```json
{
  "mcpServers": {
    "slack-jira": {
      "command": "node",
      "args": ["./dist/src/server.js"],
      "env": {
        "SLACK_TOKEN": "xoxb-your-token",
        "JIRA_BASE_URL": "https://jiraent.cms.gov",
        "JIRA_TOKEN": "your-jira-token"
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
- API tokens stored in environment variables
- Tokens never exposed to model context
- Bearer token authentication for Jira
- Bot token authentication for Slack
- Rate limiting support

### Performance
- Async/await for all operations
- Connection pooling for API calls
- Response caching where appropriate
- Pagination support for large datasets

## Troubleshooting

### Slack Issues

1. **Authentication Error**
   - Verify Bot User OAuth Token starts with `xoxb-`
   - Check token has required scopes
   - Ensure app is installed to workspace

2. **Channel Not Found**
   - Bot must be invited to private channels
   - Use channel ID instead of name when possible
   - Check channel isn't archived

3. **Missing Permissions**
   - Review bot token scopes in Slack app settings
   - Reinstall app after adding scopes
   - Check workspace admin restrictions

### Jira Issues

1. **"Jira not configured"**
   - Check `.env` has `JIRA_BASE_URL` and `JIRA_TOKEN`
   - Restart server after adding environment variables

2. **"401 Unauthorized"**
   - Token is invalid or expired
   - Generate a new Personal Access Token

3. **"403 Forbidden"**
   - You don't have permission for this operation
   - Check your Jira user permissions

See [Jira Troubleshooting](docs/JIRA_QUICKSTART.md#troubleshooting) for more details.

## Development

### Running in Development
```bash
npm run dev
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