import { WebClient } from '@slack/web-api';

// Types for tool responses
export interface MCPToolResponse<T = any> {
  content: Array<{
    type: string;
    text?: string;
    [key: string]: any;
  }>;
  isError?: boolean;
  data?: T;
}

// Initialize the Slack client with token from environment or MCP context
const client = new WebClient(process.env.SLACK_TOKEN);

/**
 * Call an MCP tool through the Slack client
 * This simulates calling through the MCP protocol but executes directly
 */
export async function callMCPTool<T = any>(
  toolName: string,
  input: Record<string, any>
): Promise<T> {
  try {
    // Map tool names to Slack SDK methods
    const toolMap: Record<string, (args: any) => Promise<any>> = {
      'slack_list_channels': (args) => client.conversations.list(args),
      'slack_get_channel_history': (args) => client.conversations.history(args),
      'slack_post_message': (args) => client.chat.postMessage(args),
      'slack_update_message': (args) => client.chat.update(args),
      'slack_delete_message': (args) => client.chat.delete(args),
      'slack_get_user_profile': (args) => client.users.profile.get(args),
      'slack_list_users': (args) => client.users.list(args),
      'slack_add_reaction': (args) => client.reactions.add(args),
      'slack_remove_reaction': (args) => client.reactions.remove(args),
      'slack_search_messages': (args) => client.search.messages(args),
      'slack_get_thread_replies': (args) => client.conversations.replies(args),
      'slack_upload_file': (args) => client.files.uploadV2(args),
    };

    const handler = toolMap[toolName];
    if (!handler) {
      throw new Error(`Unknown tool: ${toolName}`);
    }

    const result = await handler(input);
    return result as T;
  } catch (error: any) {
    throw new Error(`MCP Tool Error (${toolName}): ${error.message}`);
  }
}

/**
 * Helper to format Slack timestamps for readability
 */
export function formatSlackTimestamp(ts: string): Date {
  const timestamp = Number.parseFloat(ts);
  return new Date(timestamp * 1000);
}

/**
 * Helper to build Block Kit messages
 */
export function buildBlocks(elements: any[]): any[] {
  return elements;
}

/**
 * Helper to search and filter results locally
 */
export function filterMessages(
  messages: any[],
  predicate: (msg: any) => boolean
): any[] {
  return messages.filter(predicate);
}