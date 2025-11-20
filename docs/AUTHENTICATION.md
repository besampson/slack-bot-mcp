# JWT Authentication Guide

This guide explains how to set up and use JWT authentication for the Slack MCP Server.

## Overview

The server now requires JWT (JSON Web Token) authentication to access the SSE and message endpoints. This adds a security layer to prevent unauthorized access to your Slack integration.

## Setup

### 1. Install Dependencies

```bash
npm install
```

This will install:
- `jsonwebtoken` - JWT token generation and verification
- `bcrypt` - Secure password hashing
- Type definitions for both libraries

### 2. Configure Environment Variables

Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

### 3. Generate a JWT Secret

Generate a secure random secret for signing JWT tokens:

```bash
# On macOS/Linux:
openssl rand -base64 32

# Or use Node:
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

Add this to your `.env` file:

```env
JWT_SECRET=your-generated-secret-here
```

### 4. Generate Password Hash

Use the provided script to generate a bcrypt hash of your password:

```bash
node scripts/generate-password-hash.js mypassword
```

This will output something like:

```
=================================
Password Hash Generated
=================================

Add this to your .env file:

AUTH_PASSWORD_HASH="$2b$10$AbCdEfGhIjKlMnOpQrStUvWxYz..."

Keep this hash secret and secure!
=================================
```

Add this hash to your `.env` file along with your username:

```env
AUTH_USERNAME=admin
AUTH_PASSWORD_HASH=$2b$10$AbCdEfGhIjKlMnOpQrStUvWxYz...
```

### 5. Complete .env Example

Your `.env` file should look like:

```env
SLACK_TOKEN=xoxb-your-slack-token
JWT_SECRET=your-secure-random-jwt-secret
JWT_EXPIRES_IN=24h
AUTH_USERNAME=admin
AUTH_PASSWORD_HASH=$2b$10$your.generated.hash
PORT=3000
```

## Usage

### 1. Start the Server

```bash
npm run build
npm start
```

### 2. Login to Get JWT Token

Make a POST request to the `/login` endpoint:

```bash
curl -X POST http://localhost:3000/login \
  -H "Content-Type: application/json" \
  -d '{"username": "admin", "password": "mypassword"}'
```

Response:

```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "expiresIn": "24h",
  "message": "Login successful"
}
```

### 3. Use Token to Access Protected Endpoints

Include the token in the Authorization header:

```bash
# SSE Endpoint
curl http://localhost:3000/sse \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."

# Message Endpoint
curl -X POST "http://localhost:3000/message?sessionId=abc123" \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." \
  -H "Content-Type: application/json" \
  -d '{"method": "tools/list"}'
```

## Client Configuration

When configuring MCP clients (like Claude Desktop), you'll need to:

1. First obtain a JWT token via the `/login` endpoint
2. Configure the client to include the token in the Authorization header
3. Update the token when it expires (default: 24 hours)

### Example: Update MCP Client Configuration

If you're using a custom MCP client, add authentication headers:

```typescript
const headers = {
  'Authorization': `Bearer ${jwtToken}`,
  'Content-Type': 'application/json'
};

const eventSource = new EventSource('http://localhost:3000/sse', {
  headers: headers
});
```

## Security Best Practices

1. **Never commit `.env` file** - It's already in `.gitignore`
2. **Use strong JWT secrets** - At least 32 bytes of random data
3. **Use strong passwords** - Generate strong passwords for AUTH_PASSWORD
4. **Rotate tokens regularly** - Consider shorter expiration times in production
5. **Use HTTPS in production** - Never send JWT tokens over unencrypted connections
6. **Store tokens securely** - Don't log tokens or store them in plain text

## Token Expiration

By default, tokens expire after 24 hours. You can adjust this in `.env`:

```env
JWT_EXPIRES_IN=1h     # 1 hour
JWT_EXPIRES_IN=7d     # 7 days
JWT_EXPIRES_IN=30m    # 30 minutes
```

When a token expires, you'll receive a 403 error and need to login again.

## Troubleshooting

### "No authorization header"
- Include the Authorization header in your request
- Format: `Authorization: Bearer <token>`

### "Invalid or expired token"
- Token may have expired - login again to get a new token
- Token may be malformed - ensure it's copied correctly
- JWT_SECRET may have changed - tokens signed with old secret won't work

### "Invalid credentials"
- Check username matches AUTH_USERNAME in .env
- Check password matches the one used to generate AUTH_PASSWORD_HASH
- Regenerate password hash if needed

## API Endpoints

| Endpoint | Method | Auth Required | Description |
|----------|--------|---------------|-------------|
| `/health` | GET | No | Health check endpoint |
| `/login` | POST | No | Login to get JWT token |
| `/sse` | GET | Yes | SSE connection for MCP |
| `/message` | POST | Yes | POST messages to MCP |

## Example Integration with MCP Config

For `mcp.json` or similar configurations, you may need to handle authentication at the application level or use a proxy that adds the Authorization header.

Example proxy approach:

```typescript
// auth-proxy.ts
import express from 'express';
import fetch from 'node-fetch';

const app = express();
let cachedToken: string | null = null;

async function getToken() {
  const response = await fetch('http://localhost:3000/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      username: process.env.AUTH_USERNAME,
      password: process.env.AUTH_PASSWORD
    })
  });
  const data = await response.json();
  return data.token;
}

app.use(async (req, res) => {
  if (!cachedToken) {
    cachedToken = await getToken();
  }
  
  // Forward request with auth header
  // ... proxy implementation
});
```

## Support

For issues or questions about authentication, please create an issue in the repository.
