# PostgreSQL Database Setup Guide

This guide explains how to use PostgreSQL for multi-user authentication in the Slack MCP Server.

## Overview

The server now uses PostgreSQL to store user credentials, supporting multiple users with role-based authentication.

## Database Schema

### Tables

**`users`** - Stores user accounts
- `id` - Auto-incrementing primary key
- `username` - Unique username
- `password_hash` - Bcrypt hashed password
- `email` - Optional email address
- `is_active` - Account status (active/inactive)
- `created_at`, `updated_at` - Timestamps
- `last_login` - Last login timestamp

**`sessions`** (optional) - Tracks active JWT sessions
- `id` - Auto-incrementing primary key  
- `user_id` - Foreign key to users table
- `token_jti` - JWT token ID
- `expires_at` - Token expiration time
- `created_at`, `last_used` - Timestamps

## Quick Start with Docker Compose

### 1. Configure Environment

Copy `.env.example` to `.env` and update:

```env
# Database Configuration
DATABASE_URL=postgresql://slack_mcp_user:changeme@postgres:5432/slack_mcp
POSTGRES_DB=slack_mcp
POSTGRES_USER=slack_mcp_user
POSTGRES_PASSWORD=your-secure-password-here
POSTGRES_PORT=5432

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key
JWT_EXPIRES_IN=24h

# Server
PORT=3000
```

**Important:** Change `POSTGRES_PASSWORD` to a strong password!

### 2. Start Services

```bash
docker-compose up -d
```

This will:
- Start PostgreSQL container
- Create database and tables automatically
- Start the MCP server
- Create a default admin user

### 3. Check Logs

```bash
# Check all services
docker-compose logs -f

# Check MCP server only
docker-compose logs -f slack-mcp

# Check PostgreSQL only
docker-compose logs -f postgres
```

## User Management

### Using the CLI Tool

The easiest way to manage users:

```bash
npm run manage-users
```

This provides an interactive menu for:
- Listing all users
- Creating new users
- Updating passwords
- Deactivating users
- Deleting users

### Using API Endpoints

All user management endpoints require authentication.

#### Login
```bash
curl -X POST http://localhost:3000/login \
  -H "Content-Type: application/json" \
  -d '{"username": "admin", "password": "admin123"}'
```

Response:
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "expiresIn": "24h",
  "message": "Login successful",
  "user": {
    "id": 1,
    "username": "admin",
    "email": "admin@example.com"
  }
}
```

#### List Users
```bash
curl http://localhost:3000/api/users \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

#### Create User
```bash
curl -X POST http://localhost:3000/api/users \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "username": "newuser",
    "password": "securepassword",
    "email": "user@example.com"
  }'
```

#### Update User
```bash
curl -X PATCH http://localhost:3000/api/users/2 \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "newemail@example.com",
    "is_active": true
  }'
```

#### Deactivate User
```bash
curl -X POST http://localhost:3000/api/users/2/deactivate \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

#### Delete User
```bash
curl -X DELETE http://localhost:3000/api/users/2 \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

## Direct Database Access

### Connect to PostgreSQL

```bash
# From host machine
psql -h localhost -p 5432 -U slack_mcp_user -d slack_mcp

# Or via Docker
docker exec -it slack-mcp-postgres psql -U slack_mcp_user -d slack_mcp
```

### Useful SQL Commands

```sql
-- List all users
SELECT id, username, email, is_active, last_login FROM users;

-- Create user manually
INSERT INTO users (username, password_hash, email)
VALUES ('username', '$2b$10$hash...', 'email@example.com');

-- Update password (generate hash first)
UPDATE users 
SET password_hash = '$2b$10$newhash...'
WHERE username = 'username';

-- Deactivate user
UPDATE users SET is_active = false WHERE username = 'username';

-- Delete user
DELETE FROM users WHERE username = 'username';
```

## Default Admin Account

The database is initialized with a default admin account:

- **Username:** `admin`
- **Password:** `admin123`

**⚠️ IMPORTANT:** Change this password immediately after setup!

```bash
npm run manage-users
# Select option 3 (Update user password)
```

Or via SQL:

```sql
-- Generate hash first with bcrypt (rounds=10)
-- Then update:
UPDATE users 
SET password_hash = '$2b$10$YOUR_NEW_HASH'
WHERE username = 'admin';
```

## MCP Client Configuration

Your MCP client needs to handle authentication. Here's how it works:

### 1. Client Must Login First

```typescript
// Example: Fetch JWT token
const response = await fetch('http://localhost:3000/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ username: 'admin', password: 'password' })
});

const { token } = await response.json();
```

### 2. Include Token in Requests

```typescript
// SSE Connection
const eventSource = new EventSource('http://localhost:3000/sse', {
  headers: {
    'Authorization': `Bearer ${token}`
  }
});

// POST requests
fetch('http://localhost:3000/message?sessionId=abc123', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({ /* MCP message */ })
});
```

### 3. Handle Token Expiration

Tokens expire after 24 hours (configurable). When you get a 403 error, re-authenticate:

```typescript
if (response.status === 403) {
  // Token expired - login again
  const newToken = await login();
  // Retry request with new token
}
```

## Production Deployment

### Security Checklist

- [ ] Change default admin password
- [ ] Use strong `POSTGRES_PASSWORD`
- [ ] Use strong `JWT_SECRET` (32+ bytes)
- [ ] Enable SSL/TLS for PostgreSQL
- [ ] Use HTTPS for API endpoints
- [ ] Restrict database access to application only
- [ ] Regular database backups
- [ ] Monitor failed login attempts
- [ ] Implement rate limiting

### Database Backup

```bash
# Backup
docker exec slack-mcp-postgres pg_dump -U slack_mcp_user slack_mcp > backup.sql

# Restore
docker exec -i slack-mcp-postgres psql -U slack_mcp_user slack_mcp < backup.sql
```

### Connection Pooling

The application uses connection pooling (max 20 connections). Adjust in `src/database.ts`:

```typescript
this.pool = new Pool({
  connectionString: databaseUrl,
  max: 20,  // Adjust based on load
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});
```

## Troubleshooting

### "Database connection failed"

Check:
1. PostgreSQL container is running: `docker-compose ps`
2. DATABASE_URL is correct in `.env`
3. PostgreSQL is healthy: `docker-compose logs postgres`

### "User not found" after creating

- Check user is active: `SELECT * FROM users WHERE username = 'x';`
- Verify password hash was generated correctly

### "Cannot connect to database"

```bash
# Check if PostgreSQL port is accessible
docker exec slack-mcp-postgres pg_isready -U slack_mcp_user

# Check network connectivity
docker network inspect slack-bot-mcp_mcp-network
```

### Migration from .env-based Auth

To migrate from the old single-user `.env` auth:

1. Start with PostgreSQL setup
2. Create new users via CLI or API
3. Update MCP clients to use new authentication
4. Remove `AUTH_USERNAME` and `AUTH_PASSWORD_HASH` from `.env`

## API Reference

| Endpoint | Method | Auth | Description |
|----------|--------|------|-------------|
| `/health` | GET | No | Health check |
| `/login` | POST | No | Get JWT token |
| `/api/users` | GET | Yes | List users |
| `/api/users` | POST | Yes | Create user |
| `/api/users/:id` | PATCH | Yes | Update user |
| `/api/users/:id/deactivate` | POST | Yes | Deactivate user |
| `/api/users/:id` | DELETE | Yes | Delete user |
| `/sse` | GET | Yes | MCP SSE connection |
| `/message` | POST | Yes | MCP messages |

## Support

For issues:
1. Check logs: `docker-compose logs`
2. Verify database connection
3. Test with CLI tool: `npm run manage-users`
4. Create GitHub issue with error details
