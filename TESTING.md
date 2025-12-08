# Testing the MCP Server Locally

## Prerequisites

1. **Slack Bot Token** - Get from https://api.slack.com/apps
2. **Jira Personal Access Token** (Optional) - Get from https://jiraent.cms.gov

## Setup Steps

### 1. Configure Environment Variables

Make sure your `.env` file has the required tokens:

```bash
# Required for Slack
SLACK_TOKEN=xoxb-your-actual-slack-token

# Optional for Jira
JIRA_BASE_URL=https://jiraent.cms.gov
JIRA_TOKEN=your-jira-personal-access-token
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Build the Project

```bash
npm run build
```

### 4. Run the Server

```bash
npm start
```

You should see:
```
Jira integration enabled  # (if Jira is configured)
Slack & Jira MCP Server running on stdio
```

## Testing Methods

### Method 1: Using Claude Desktop (Recommended)

1. **Install Claude Desktop** from https://claude.ai/download

2. **Configure MCP Server**

   On macOS, edit: `~/Library/Application Support/Claude/claude_desktop_config.json`

   Add your server configuration:

   ```json
   {
     "mcpServers": {
       "slack-jira": {
         "command": "node",
         "args": ["/Users/brycesampson/bryce-projects/slack-mcp/dist/src/server.js"],
         "env": {
           "SLACK_TOKEN": "xoxb-your-slack-token",
           "JIRA_BASE_URL": "https://jiraent.cms.gov",
           "JIRA_TOKEN": "your-jira-token"
         }
       }
     }
   }
   ```

3. **Restart Claude Desktop**

4. **Test it!** Open a new conversation and try:
   - "List my Slack channels"
   - "Send a message to #general saying 'Hello from MCP!'"
   - "Create a Jira issue in project PROJ with summary 'Test issue'"
   - "Search for Jira issues with status In Progress"

### Method 2: Using MCP Inspector (CLI Testing)

1. **Install MCP Inspector**

   ```bash
   npx @modelcontextprotocol/inspector node dist/src/server.js
   ```

2. **This will open a web interface** where you can:
   - See all available tools
   - Test tool calls manually
   - View request/response data

### Method 3: Direct Node Testing

Create a test script to call the tools directly:

**Create `test-local.ts`:**

```typescript
import { config } from 'dotenv';

// Load environment variables
config();

// Test Slack
import { listChannels, getChannelByName } from './servers/slack/channels/listchannels.js';

async function testSlack() {
  console.log('Testing Slack...');
  
  try {
    const channels = await listChannels({ limit: 5 });
    console.log(`✓ Found ${channels.channels.length} channels`);
    
    const general = await getChannelByName('general');
    if (general) {
      console.log(`✓ Found #general channel: ${general.id}`);
    }
  } catch (error) {
    console.error('✗ Slack error:', error.message);
  }
}

// Test Jira (if configured)
async function testJira() {
  if (!process.env.JIRA_TOKEN) {
    console.log('⊘ Jira not configured, skipping');
    return;
  }
  
  console.log('\nTesting Jira...');
  
  try {
    const { getProjects } = await import('./servers/jira/projects/getProjects.js');
    const { projects } = await getProjects();
    console.log(`✓ Found ${projects.length} Jira projects`);
    
    if (projects.length > 0) {
      console.log(`  First project: ${projects[0].key} - ${projects[0].name}`);
    }
  } catch (error) {
    console.error('✗ Jira error:', error.message);
  }
}

// Run tests
async function runTests() {
  await testSlack();
  await testJira();
  console.log('\n✓ All tests complete!');
}

runTests();
```

**Run it:**

```bash
npx tsx test-local.ts
```

## Testing Individual Features

### Test Slack Integration

```bash
# Start the server
npm start
```

In Claude or MCP Inspector, try:

1. **List channels:**
   ```
   Use slack_list_channels
   ```

2. **Get channel history:**
   ```
   Use slack_get_channel_history with channel ID
   ```

3. **Post a message:**
   ```
   Use slack_post_message to send "Test message" to #test-channel
   ```

4. **Search messages:**
   ```
   Use slack_search_messages to find messages containing "hello"
   ```

### Test Jira Integration

1. **List projects:**
   ```
   Use jira_get_projects
   ```

2. **Create an issue:**
   ```
   Use jira_create_issue to create a task in project PROJ
   ```

3. **Search issues:**
   ```
   Use jira_search_issues with JQL: project = PROJ AND status = Open
   ```

4. **Update an issue:**
   ```
   Use jira_update_issue to change priority of PROJ-123
   ```

5. **Get transitions:**
   ```
   Use jira_get_transitions for issue PROJ-123
   ```

## Debugging

### Enable Debug Logging

Add to your `.env`:

```bash
DEBUG=*
NODE_ENV=development
```

### Check Server Output

The server logs to stderr, so you'll see:
- Connection status
- Tool calls being made
- Any errors

### Common Issues

1. **"SLACK_TOKEN environment variable is required"**
   - Check your `.env` file has `SLACK_TOKEN`
   - Make sure it starts with `xoxb-`
   - Verify the token is valid in https://api.slack.com/apps

2. **"Jira integration not configured"**
   - This is normal if you haven't set `JIRA_TOKEN`
   - Jira features won't be available but Slack will still work

3. **"Error: Unknown tool"**
   - Make sure you built the project: `npm run build`
   - Check you're using the correct tool names

4. **Connection Refused**
   - Make sure the server is running
   - Check the path in your MCP config is correct
   - Verify environment variables are set

### View Available Tools

When the server starts, you can check which tools are registered:

```bash
# In MCP Inspector, click "List Tools"
# Or in Claude, ask: "What MCP tools are available?"
```

## Quick Verification Script

Create `verify.ts`:

```typescript
#!/usr/bin/env node
import { config } from 'dotenv';
config();

console.log('🔍 Verifying MCP Server Configuration\n');

// Check Slack
if (process.env.SLACK_TOKEN) {
  console.log('✓ SLACK_TOKEN is set');
  if (process.env.SLACK_TOKEN.startsWith('xoxb-')) {
    console.log('  ✓ Token format looks correct');
  } else {
    console.log('  ⚠ Token should start with xoxb-');
  }
} else {
  console.log('✗ SLACK_TOKEN is missing');
}

// Check Jira
if (process.env.JIRA_BASE_URL && process.env.JIRA_TOKEN) {
  console.log('✓ Jira is configured');
  console.log(`  URL: ${process.env.JIRA_BASE_URL}`);
} else {
  console.log('⊘ Jira is not configured (optional)');
}

// Check build
import { existsSync } from 'fs';
if (existsSync('./dist/src/server.js')) {
  console.log('✓ Project is built');
} else {
  console.log('✗ Project not built - run: npm run build');
}

console.log('\n✓ Configuration check complete!');
```

Run it:

```bash
npx tsx verify.ts
```

## Next Steps

1. **Start with simple tests** - List channels, get projects
2. **Try read operations first** - Get issues, search messages
3. **Then write operations** - Post messages, create issues
4. **Test error handling** - Try invalid inputs to see error messages

## Getting Help

- Check server logs for detailed error messages
- Verify API tokens are valid and have correct permissions
- Review tool schemas in `src/server.ts`
- Check the README.md for API documentation
