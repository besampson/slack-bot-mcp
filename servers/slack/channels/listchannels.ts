import { callMCPTool } from '../../../src/client.js';

interface Channel {
  id: string;
  name: string;
  is_channel: boolean;
  is_group: boolean;
  is_im: boolean;
  is_mpim: boolean;
  is_private: boolean;
  created: number;
  is_archived: boolean;
  is_general: boolean;
  unlinked: number;
  name_normalized: string;
  is_shared: boolean;
  is_org_shared: boolean;
  is_member: boolean;
  is_pending_ext_shared: boolean;
  pending_shared: string[];
  context_team_id: string;
  updated: number;
  parent_conversation?: string;
  creator: string;
  is_ext_shared: boolean;
  shared_team_ids: string[];
  pending_connected_team_ids: string[];
  is_pending_ext_shared_channel: boolean;
  topic?: {
    value: string;
    creator: string;
    last_set: number;
  };
  purpose?: {
    value: string;
    creator: string;
    last_set: number;
  };
  previous_names?: string[];
  num_members?: number;
}

interface ListChannelsInput {
  cursor?: string;
  exclude_archived?: boolean;
  limit?: number;
  team_id?: string;
  types?: string;
}

interface ListChannelsResponse {
  ok: boolean;
  channels: Channel[];
  response_metadata?: {
    next_cursor: string;
  };
}

/**
 * List all channels in the workspace
 */
export async function listChannels(
  input: ListChannelsInput = {}
): Promise<ListChannelsResponse> {
  return callMCPTool<ListChannelsResponse>('slack_list_channels', {
    cursor: input.cursor,
    exclude_archived: input.exclude_archived ?? true,
    limit: input.limit ?? 100,
    team_id: input.team_id,
    types: input.types ?? 'public_channel,private_channel',
  });
}

/**
 * Get a channel by name
 */
export async function getChannelByName(name: string): Promise<Channel | undefined> {
  const response = await listChannels({ exclude_archived: false });
  return response.channels.find(ch => ch.name === name);
}

/**
 * Get only public channels
 */
export async function getPublicChannels(): Promise<Channel[]> {
  const response = await listChannels({ exclude_archived: true });
  return response.channels.filter(ch => !ch.is_private);
}

/**
 * Get channels the bot is a member of
 */
export async function getMemberChannels(): Promise<Channel[]> {
  const response = await listChannels({ exclude_archived: true });
  return response.channels.filter(ch => ch.is_member);
}
