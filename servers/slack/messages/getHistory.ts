import { callMCPTool } from '../../../src/client.js';

interface Message {
  type: string;
  user?: string;
  text: string;
  ts: string;
  thread_ts?: string;
  reply_count?: number;
  reply_users_count?: number;
  latest_reply?: string;
  reply_users?: string[];
  reactions?: Array<{
    name: string;
    count: number;
    users: string[];
  }>;
  attachments?: any[];
  blocks?: any[];
  files?: any[];
  subtype?: string;
  bot_id?: string;
}

interface GetChannelHistoryInput {
  channel: string;
  cursor?: string;
  inclusive?: boolean;
  latest?: string;
  limit?: number;
  oldest?: string;
}

interface GetChannelHistoryResponse {
  ok: boolean;
  messages: Message[];
  has_more: boolean;
  pin_count?: number;
  channel_actions_ts?: string;
  channel_actions_count?: number;
  response_metadata?: {
    next_cursor: string;
  };
}

/**
 * Get channel message history
 */
export async function getChannelHistory(
  input: GetChannelHistoryInput
): Promise<GetChannelHistoryResponse> {
  return callMCPTool<GetChannelHistoryResponse>('slack_get_channel_history', {
    channel: input.channel,
    cursor: input.cursor,
    inclusive: input.inclusive ?? false,
    latest: input.latest,
    limit: input.limit ?? 100,
    oldest: input.oldest,
  });
}

/**
 * Get recent messages from the last N hours
 */
export async function getRecentMessages(
  channelId: string,
  hours: number = 24
): Promise<Message[]> {
  const oldest = (Date.now() / 1000 - hours * 3600).toString();
  
  const response = await getChannelHistory({
    channel: channelId,
    oldest,
    limit: 100,
  });
  
  return response.messages;
}

/**
 * Get messages from a specific user
 */
export async function getMessagesFromUser(
  channelId: string,
  userId: string,
  limit: number = 50
): Promise<Message[]> {
  const response = await getChannelHistory({
    channel: channelId,
    limit,
  });
  
  return response.messages.filter(msg => msg.user === userId);
}

/**
 * Get threaded messages (messages with replies)
 */
export async function getThreadedMessages(
  channelId: string,
  limit: number = 50
): Promise<Message[]> {
  const response = await getChannelHistory({
    channel: channelId,
    limit,
  });
  
  return response.messages.filter(msg => msg.reply_count && msg.reply_count > 0);
}

/**
 * Search for specific text in channel messages
 */
export async function searchChannelMessages(
  channelId: string,
  searchText: string,
  limit: number = 100
): Promise<Message[]> {
  const response = await getChannelHistory({
    channel: channelId,
    limit,
  });
  
  const lowerSearch = searchText.toLowerCase();
  return response.messages.filter(msg => 
    msg.text.toLowerCase().includes(lowerSearch)
  );
}
