#!/usr/bin/env node
import { config } from 'dotenv';
import { existsSync } from 'fs';

config();

console.log('🔍 Verifying MCP Server Configuration\n');

let hasErrors = false;

// Check Slack
console.log('📱 Slack Configuration:');
if (process.env.SLACK_TOKEN) {
  console.log('  ✓ SLACK_TOKEN is set');
  if (process.env.SLACK_TOKEN.startsWith('xoxb-')) {
    console.log('  ✓ Token format looks correct (starts with xoxb-)');
  } else {
    console.log('  ⚠️  Warning: Token should start with xoxb-');
  }
} else {
  console.log('  ✗ SLACK_TOKEN is missing (REQUIRED)');
  hasErrors = true;
}

// Check Jira
console.log('\n🎫 Jira Configuration:');
if (process.env.JIRA_BASE_URL && process.env.JIRA_TOKEN) {
  console.log('  ✓ Jira is configured');
  console.log(`  ✓ Base URL: ${process.env.JIRA_BASE_URL}`);
  console.log('  ✓ Token is set');
} else {
  console.log('  ⊘ Jira is not configured (optional)');
  if (process.env.JIRA_BASE_URL && !process.env.JIRA_TOKEN) {
    console.log('  ⚠️  JIRA_BASE_URL is set but JIRA_TOKEN is missing');
  }
  if (!process.env.JIRA_BASE_URL && process.env.JIRA_TOKEN) {
    console.log('  ⚠️  JIRA_TOKEN is set but JIRA_BASE_URL is missing');
  }
}

// Check build
console.log('\n📦 Build Status:');
if (existsSync('./dist/src/server.js')) {
  console.log('  ✓ Project is built');
  console.log('  ✓ Server file exists: ./dist/src/server.js');
} else {
  console.log('  ✗ Project not built');
  console.log('  → Run: npm run build');
  hasErrors = true;
}

// Check if node_modules exists
console.log('\n📚 Dependencies:');
if (existsSync('./node_modules')) {
  console.log('  ✓ Dependencies installed');
} else {
  console.log('  ✗ Dependencies not installed');
  console.log('  → Run: npm install');
  hasErrors = true;
}

// Summary
console.log('\n' + '─'.repeat(50));
if (hasErrors) {
  console.log('❌ Configuration has errors - please fix them before starting');
  process.exit(1);
} else {
  console.log('✅ Configuration looks good!');
  console.log('\nTo start the server, run:');
  console.log('  npm start');
  console.log('\nFor development with auto-reload:');
  console.log('  npm run dev');
}
