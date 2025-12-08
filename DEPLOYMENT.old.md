# Deployment Guide - Hostinger Linux Server with Docker

This guide will help you deploy the Slack MCP Server on your Hostinger Linux server using Docker. This server exposes an HTTP/SSE endpoint that can be accessed remotely by AI assistants like GitHub Copilot.

## Overview

This MCP server provides two transport modes:
- **HTTP/SSE (default)**: For remote connections (Copilot, Claude Desktop, etc.) - runs on port 3000
- **stdio**: For local Claude Desktop connections

## Prerequisites

- Linux server on Hostinger with SSH access
- Docker and Docker Compose installed on the server
- Slack Bot User OAuth Token (from https://api.slack.com/apps)
- Open port 3000 on your server firewall (for HTTP/SSE access)

## Step 1: Verify Docker Installation

SSH into your Hostinger server and verify Docker is installed:

```bash
docker --version
docker-compose --version
```

If Docker is not installed, install it:

```bash
# Update package list
sudo apt update

# Install Docker
sudo apt install -y docker.io docker-compose

# Start Docker service
sudo systemctl start docker
sudo systemctl enable docker

# Add your user to docker group (to run docker without sudo)
sudo usermod -aG docker $USER

# Log out and back in for group changes to take effect
```

## Step 2: Clone or Upload the Repository

### Option A: Clone from Git (if repository is on GitHub)

```bash
cd ~
git clone <your-repository-url>
cd slack-mcp
```

### Option B: Upload files via SCP

From your local machine:

```bash
scp -r /path/to/slack-mcp user@your-hostinger-server:/home/user/slack-mcp
```

### Option C: Upload via SFTP

Use an SFTP client like FileZilla to upload the entire project directory to your server.

## Step 3: Configure Environment Variables

Create a `.env` file with your Slack token:

```bash
cd ~/slack-mcp
cp .env.example .env
nano .env  # or use vim, vi, etc.
```

Edit the `.env` file and add your actual Slack Bot User OAuth Token:

```env
SLACK_TOKEN=xoxb-your-actual-bot-token-here
NODE_ENV=production
```

Save and exit (Ctrl+X, then Y, then Enter for nano).

## Step 4: Build and Run with Docker Compose

Build the Docker image:

```bash
docker-compose build
```

Start the container:

```bash
docker-compose up -d
```

The `-d` flag runs the container in detached mode (background).

## Step 5: Verify Deployment

Check if the container is running:

```bash
docker-compose ps
```

View container logs:

```bash
docker-compose logs -f slack-mcp
```

Press Ctrl+C to exit log viewing.

Test the HTTP endpoint:

```bash
# Test health check
curl http://localhost:3000/health

# If you configured a domain/IP, test from your local machine:
curl http://your-server-ip:3000/health
```

You should see: `{"status":"ok","service":"slack-mcp-server"}`

## Step 6: Configure Firewall (Important!)

To allow external connections (like GitHub Copilot), you need to open port 3000:

```bash
# For ufw firewall
sudo ufw allow 3000/tcp
sudo ufw reload

# For iptables
sudo iptables -A INPUT -p tcp --dport 3000 -j ACCEPT
sudo iptables-save
```

## Step 7: Connect with GitHub Copilot

Once deployed, configure your AI assistant to connect to the MCP server:

### GitHub Copilot Configuration

Add to your Copilot settings (exact method depends on your IDE):

```json
{
  "mcp": {
    "servers": {
      "slack": {
        "url": "http://your-hostinger-server-ip:3000/sse",
        "transport": "sse"
      }
    }
  }
}
```

Replace `your-hostinger-server-ip` with your actual server IP or domain.

### Claude Desktop Configuration (Alternative)

If using Claude Desktop, add to your configuration file:

**macOS**: `~/Library/Application Support/Claude/claude_desktop_config.json`
**Windows**: `%APPDATA%/Claude/claude_desktop_config.json`

```json
{
  "mcpServers": {
    "slack": {
      "url": "http://your-hostinger-server-ip:3000/sse",
      "transport": "sse"
    }
  }
}
```

## Step 8: Test the Connection

After configuring your AI assistant, test the connection by asking it to use one of the Slack tools:

Example prompts:
- "List my Slack channels"
- "Search for messages containing 'bug' in Slack"
- "Get recent messages from the #general channel"

## Step 9: Managing the Container

### Stop the container:
```bash
docker-compose stop
```

### Start the container:
```bash
docker-compose start
```

### Restart the container:
```bash
docker-compose restart
```

### Stop and remove the container:
```bash
docker-compose down
```

### Rebuild and restart after code changes:
```bash
docker-compose down
docker-compose build
docker-compose up -d
```

## Step 10: Auto-Start on Server Reboot

The `docker-compose.yml` file is already configured with `restart: unless-stopped`, which means the container will automatically restart if the server reboots.

To ensure Docker starts on boot:

```bash
sudo systemctl enable docker
```

## Updating the Deployment

When you update your code:

```bash
cd ~/slack-mcp

# Pull latest changes (if using git)
git pull

# Rebuild and restart
docker-compose down
docker-compose build
docker-compose up -d
```

## Monitoring and Logs

### View real-time logs:
```bash
docker-compose logs -f
```

### View last 100 lines of logs:
```bash
docker-compose logs --tail=100
```

### Create a logs directory (already configured in docker-compose.yml):
```bash
mkdir -p logs
```

The logs directory is mounted as a volume, so you can access logs from the host system at `~/slack-mcp/logs/`.

## Troubleshooting

### Container won't start:
```bash
# Check logs for errors
docker-compose logs

# Check if port is already in use (if you exposed ports)
sudo netstat -tulpn | grep LISTEN

# Remove and recreate container
docker-compose down
docker-compose up -d
```

### Permission issues:
```bash
# Ensure .env file has correct permissions
chmod 600 .env

# Fix ownership if needed
sudo chown -R $USER:$USER ~/slack-mcp
```

### Out of disk space:
```bash
# Clean up old Docker images and containers
docker system prune -a

# Check disk usage
df -h
docker system df
```

### Container keeps restarting:
```bash
# Check logs for errors
docker-compose logs --tail=50

# Verify environment variables
docker-compose config

# Check if SLACK_TOKEN is valid
docker-compose exec slack-mcp env | grep SLACK_TOKEN
```

## Security Best Practices

1. **Protect your .env file:**
   ```bash
   chmod 600 .env
   ```

2. **Keep Docker updated:**
   ```bash
   sudo apt update && sudo apt upgrade
   ```

3. **Use firewall rules** to restrict access to your server

4. **Regularly backup** your configuration:
   ```bash
   # Backup .env file
   cp .env .env.backup
   ```

5. **Monitor logs** for suspicious activity

## Resource Management

### Check container resource usage:
```bash
docker stats slack-mcp-server
```

### Limit container resources (edit docker-compose.yml):
```yaml
services:
  slack-mcp:
    # ... other settings ...
    deploy:
      resources:
        limits:
          cpus: '0.5'
          memory: 512M
```

## Advanced: Running Multiple Instances

If you need to run multiple MCP servers, create separate directories and docker-compose files with different container names and network configurations.

## Support

For issues specific to:
- **Docker**: Check Docker documentation at https://docs.docker.com
- **Hostinger**: Contact Hostinger support
- **Slack MCP Server**: Check the main README.md or create an issue on GitHub

## Quick Reference

```bash
# Status
docker-compose ps

# Start
docker-compose up -d

# Stop
docker-compose down

# Logs
docker-compose logs -f

# Restart
docker-compose restart

# Update
git pull && docker-compose down && docker-compose build && docker-compose up -d
```
