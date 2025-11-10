import { callMCPTool } from '../../../src/client.js';

interface SearchMessagesInput {
  query: string;
  sort?: 'score' | 'timestamp';
  sort_dir?: 'asc' | 'desc';
  count?: number;
}

interface SearchResult {
  message: {
    type: string;
    user?: string;
    username?: string;
    text: string;
    ts: string;
    permalink: string;
    channel?: {
      id: string;
      name: string;
    };
    attachments?: any[];
    blocks?: any[];
  };
  channel?: {
    id: string;
    name: string;
  };
  permalink: string;
  score?: number;
  next?: any;
  next_2?: any;
  previous?: any;
  previous_2?: any;
}

interface SearchMessagesResponse {
  ok: boolean;
  query: string;
  messages?: {
    total: number;
    pagination: {
      total_count: number;
      page_count: number;
      page: number;
      per_page: number;
      first: number;
      last: number;
    };
    paging: {
      count: number;
      total: number;
      page: number;
      pages: number;
    };
    matches: SearchResult[];
  };
}

/**
 * Search for messages across the entire workspace
 * 
 * @param input - Search parameters
 * @returns Search results with messages
 * 
 * @example
 * ```typescript
 * // Simple text search
 * const results = await searchMessages({ query: 'deployment' });
 * 
 * // Search with filters
 * const filtered = await searchMessages({
 *   query: 'from:john in:general bug',
 *   sort: 'timestamp',
 *   sort_dir: 'desc',
 *   count: 50
 * });
 * 
 * // Search with date range
 * const recent = await searchMessages({
 *   query: 'error after:2024-01-01 before:2024-02-01'
 * });
 * ```
 */
export async function searchMessages(
  input: SearchMessagesInput
): Promise<SearchMessagesResponse> {
  return callMCPTool<SearchMessagesResponse>('slack_search_messages', {
    query: input.query,
    sort: input.sort ?? 'score',
    sort_dir: input.sort_dir ?? 'desc',
    count: input.count ?? 20,
  });
}

/**
 * Advanced search with query builder
 */
export class SearchQueryBuilder {
  private parts: string[] = [];

  text(text: string): this {
    this.parts.push(text);
    return this;
  }

  from(user: string): this {
    this.parts.push(`from:${user}`);
    return this;
  }

  to(user: string): this {
    this.parts.push(`to:${user}`);
    return this;
  }

  inChannel(channel: string): this {
    this.parts.push(`in:${channel}`);
    return this;
  }

  hasLink(): this {
    this.parts.push('has:link');
    return this;
  }

  hasEmoji(emoji: string): this {
    this.parts.push(`has::${emoji}:`);
    return this;
  }

  hasFile(): this {
    this.parts.push('has:file');
    return this;
  }

  isStarred(): this {
    this.parts.push('is:starred');
    return this;
  }

  after(date: string | Date): this {
    const dateStr = date instanceof Date 
      ? date.toISOString().split('T')[0]
      : date;
    this.parts.push(`after:${dateStr}`);
    return this;
  }

  before(date: string | Date): this {
    const dateStr = date instanceof Date
      ? date.toISOString().split('T')[0]
      : date;
    this.parts.push(`before:${dateStr}`);
    return this;
  }

  during(date: string | Date): this {
    const dateStr = date instanceof Date
      ? date.toISOString().split('T')[0]
      : date;
    this.parts.push(`during:${dateStr}`);
    return this;
  }

  build(): string {
    return this.parts.join(' ');
  }

  async execute(
    options?: { sort?: 'score' | 'timestamp'; sort_dir?: 'asc' | 'desc'; count?: number }
  ): Promise<SearchMessagesResponse> {
    return searchMessages({
      query: this.build(),
      ...options,
    });
  }
}

/**
 * Search for messages from a specific user
 */
export async function searchMessagesFromUser(
  username: string,
  text?: string,
  count: number = 20
): Promise<SearchResult[]> {
  const query = new SearchQueryBuilder()
    .from(username);
  
  if (text) {
    query.text(text);
  }
  
  const response = await query.execute({ count });
  return response.messages?.matches || [];
}

/**
 * Search for messages in a specific channel
 */
export async function searchInChannel(
  channelName: string,
  text: string,
  count: number = 20
): Promise<SearchResult[]> {
  const query = new SearchQueryBuilder()
    .inChannel(channelName)
    .text(text);
  
  const response = await query.execute({ count });
  return response.messages?.matches || [];
}

/**
 * Search for recent messages (last N days)
 */
export async function searchRecentMessages(
  text: string,
  days: number = 7
): Promise<SearchResult[]> {
  const date = new Date();
  date.setDate(date.getDate() - days);
  
  const query = new SearchQueryBuilder()
    .text(text)
    .after(date);
  
  const response = await query.execute({ sort: 'timestamp', sort_dir: 'desc' });
  return response.messages?.matches || [];
}

/**
 * Search for messages with specific reactions
 */
export async function searchMessagesWithEmoji(
  emoji: string,
  text?: string
): Promise<SearchResult[]> {
  const query = new SearchQueryBuilder()
    .hasEmoji(emoji);
  
  if (text) {
    query.text(text);
  }
  
  const response = await query.execute();
  return response.messages?.matches || [];
}

/**
 * Get trending topics (most discussed terms in recent messages)
 */
export async function getTrendingTopics(
  days: number = 7,
  minMentions: number = 3
): Promise<Map<string, number>> {
  const date = new Date();
  date.setDate(date.getDate() - days);
  
  // This is a simplified implementation
  // In production, you'd want more sophisticated text analysis
  const commonWords = new Set(['the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for']);
  const wordCounts = new Map<string, number>();
  
  // Search for all recent messages
  const response = await new SearchQueryBuilder()
    .after(date)
    .execute({ count: 100, sort: 'timestamp' });
  
  if (response.messages?.matches) {
    for (const match of response.messages.matches) {
      const words = match.message.text
        .toLowerCase()
        .replace(/[^\w\s]/g, '')
        .split(/\s+/)
        .filter(word => word.length > 3 && !commonWords.has(word));
      
      for (const word of words) {
        wordCounts.set(word, (wordCounts.get(word) || 0) + 1);
      }
    }
  }
  
  // Filter by minimum mentions and sort
  const filtered = new Map(
    Array.from(wordCounts.entries())
      .filter(([_, count]) => count >= minMentions)
      .sort((a, b) => b[1] - a[1])
  );
  
  return filtered;
}