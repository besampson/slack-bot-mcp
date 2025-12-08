# Deployment Guide - HTTP/SSE Server

## Quick Start

### 1. Build and Run Locally

```bash
# Install dependencies
npm install

# Build the project
npm run build

# Start the HTTP server (port 3000)
npm start
```

The server will start on port 3000:
```
Jira integration enabled (if configured)
Slack & Jira MCP Server running on http://0.0.0.0:3000
Health check: http://0.0.0.0:3000/health
SSE endpoint: http://0.0.0.0:3000/sse
```

### 2. Test the Server

```bash
# Health check
curl http://localhost:3000/health

# Expected response:
# {"status":"ok","slack":true,"jira":true}
```

## Configure Your MCP Client

Update `.vscode/mcp.json` (or your MCP client config):

```json
{
  "servers": {
    "slack-jira": {
      "type": "sse",
      "url": "http://82.180.136.215:3000/sse"
    }
  }
}
```

For local testing:
```json
{
  "servers": {
    "slack-jira": {
      "type": "sse",
      "url": "http://localhost:3000/sse"
    }
  }
}
```

## Deploy to Remote Server

### Using PM2 (Recommended)

```bash
# On your server
npm install -g pm2

# Start the server
pm2 start npm --name "slack-jira-mcp" -- start

# Make it persist across reboots
pm2 save
pm2 startup
```

### Using Docker

```bash
# Build image
docker build -t slack-jira-mcp .

# Run container
docker run -d \
  --name slack-jira-mcp \
  -p 3000:3000 \
  -e SLACK_TOKEN=xoxb-your-token \
  -e JIRA_BASE_URL=https://jiraent.cms.gov \
  -e JIRA_TOKEN=your-jira-token \
  --restart unless-stopped \
  slack-jira-mcp
```

## Environment Variables

Create `.env` file:

```bash
# Required
SLACK_TOKEN=xoxb-your-slack-bot-token

# Optional - for Jira integration
JIRA_BASE_URL=https://jiraent.cms.gov
JIRA_TOKEN=your-jira-personal-access-token

# Optional - server configuration
PORT=3000
NODE_ENV=production
```

## Firewall Setup

Open port 3000:

```bash
# UFW (Ubuntu)
sudo ufw allow 3000/tcp

# Or firewalld (CentOS)
sudo firewall-cmd --permanent --add-port=3000/tcp
sudo firewall-cmd --reload
```

## Monitoring

```bash
# Check health
curl http://your-server:3000/health

# PM2 logs
pm2 logs slack-jira-mcp

# PM2 monitoring
pm2 monit

# Docker logs
docker logs -f slack-jira-mcp
```

## Troubleshooting

**Server won't start:**
- Check `.env` has `SLACK_TOKEN`
- Verify port 3000 is available: `lsof -i :3000`
- Check logs for errors

**Can't connect remotely:**
- Test locally first: `curl http://localhost:3000/health`
- Check firewall allows port 3000
- Verify server IP is correct

**Jira not working:**
- Check `JIRA_BASE_URL` and `JIRA_TOKEN` are set
- Test token: `curl -H "Authorization: Bearer $JIRA_TOKEN" $JIRA_BASE_URL/rest/api/2/myself`
