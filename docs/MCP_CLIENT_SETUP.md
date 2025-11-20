# MCP Client Setup with Authentication

## Overview

The Slack MCP server now requires JWT authentication. This means you need to:
1. Login to get a JWT token
2. Include that token in all MCP requests

## Option 1: Using with Claude Desktop (Recommended)

Since Claude Desktop's MCP client doesn't support custom headers, you need to run the server without authentication OR use a proxy.

### A. Disable Authentication for Local Development

Add an environment variable to bypass authentication for localhost:

```bash
# In your .env file
DISABLE_AUTH_FOR_LOCALHOST=true
```

Then modify the server to check this flag (see code changes below).

### B. Use Authentication Proxy

Create a local proxy that adds the JWT token to requests automatically.

## Option 2: Using with Custom MCP Client

If you're building your own MCP client, include the JWT token in the Authorization header:

```typescript
const token = 'YOUR_JWT_TOKEN_HERE';

// For SSE endpoint
const eventSource = new EventSource('http://localhost:3000/sse', {
  headers: {
    'Authorization': `Bearer ${token}`
  }
});

// For message endpoint
fetch('http://localhost:3000/message?sessionId=YOUR_SESSION_ID', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  },
  body: JSON.stringify(message)
});
```

## Option 3: Claude Desktop Configuration

Update your Claude Desktop MCP settings (`~/Library/Application Support/Claude/claude_desktop_config.json` on macOS):

```json
{
  "mcpServers": {
    "slack": {
      "command": "node",
      "args": ["/Users/brycesampson/bryce-projects/slack-mcp/dist/server-http.js"],
      "env": {
        "SLACK_TOKEN": "your-slack-token",
        "JWT_SECRET": "your-jwt-secret",
        "DATABASE_URL": "postgresql://slack_mcp_user:changeme@localhost:5432/slack_mcp"
      }
    }
  }
}
```

## Getting Your JWT Token

1. Start the server:
   ```bash
   npm start
   ```

2. Login to get a token:
   ```bash
   curl -X POST http://localhost:3000/login \
     -H "Content-Type: application/json" \
     -d '{"username": "admin", "password": "admin123"}'
   ```

3. You'll receive a response like:
   ```json
   {
     "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
     "expiresIn": "24h",
     "message": "Login successful"
   }
   ```

4. Use this token in your Authorization header as shown above.

## Troubleshooting

### "No authorization header" Error

Make sure you're including the `Authorization: Bearer YOUR_TOKEN` header in all requests to:
- `/sse` (SSE endpoint)
- `/message` (POST messages)
- `/api/users/*` (User management)

The following endpoints do NOT require authentication:
- `/health` (health check)
- `/login` (get JWT token)

### Token Expired

JWT tokens expire after 24 hours by default. Get a new token by logging in again.

### VS Code Can't Connect

If you're using VS Code's MCP feature, you may need to disable authentication for local development (Option 1A above).
