/**
 * Slack MCP Server Tools
 * 
 * This module exports all available Slack tools for use in code execution environments.
 * Tools are organized by category for easy discovery and navigation.
 */

// Channel operations
export * from './channels/listchannels.js';

// Message operations
export * from './messages/postMessage.js';
export * from './messages/getHistory.js';

// User operations
export * from './users/getUser.js';

// Search operations
export * from './search/searchMessages.js';

// Re-export common types and utilities
export type { MCPToolResponse } from '../../src/client.js';
export { formatSlackTimestamp, buildBlocks, filterMessages } from '../../src/client.js';

/**
 * Quick reference for available tools:
 * 
 * Channels:
 * - listChannels(): List all channels
 * - getChannelByName(name): Find a channel by name
 * - getPublicChannels(): Get only public channels
 * - getMemberChannels(): Get channels bot is member of
 * 
 * Messages:
 * - postMessage(input): Send a message
 * - getChannelHistory(input): Get message history
 * - sendFormattedMessage(): Send formatted message with sections
 * - sendInteractiveMessage(): Send message with buttons
 * - replyToThread(): Reply to a thread
 * - getMessagesFromUser(): Get messages from specific user
 * - getThreadedMessages(): Get messages with replies
 * - getRecentMessages(): Get messages from last N hours
 * - searchChannelMessages(): Search for text in channel
 * 
 * Users:
 * - getUserProfile(input): Get user profile
 * - listUsers(): List all users
 * - findUserByEmail(email): Find user by email
 * - findUserByDisplayName(name): Find user by name
 * - getActiveUsers(): Get non-deleted users
 * - getBotUsers(): Get bot users
 * - getAdminUsers(): Get admin users
 * - getUserStatus(userId): Get user's status
 */