import { callMCPTool } from '../../../src/client.js';

interface GetUserInput {
  user: string;
  include_labels?: boolean;
}

interface ListUsersInput {
  cursor?: string;
  include_locale?: boolean;
  limit?: number;
}

interface UserProfile {
  title?: string;
  phone?: string;
  skype?: string;
  real_name?: string;
  real_name_normalized?: string;
  display_name?: string;
  display_name_normalized?: string;
  fields?: Record<string, any>;
  status_text?: string;
  status_emoji?: string;
  status_emoji_display_info?: any[];
  status_expiration?: number;
  avatar_hash?: string;
  email?: string;
  first_name?: string;
  last_name?: string;
  image_24?: string;
  image_32?: string;
  image_48?: string;
  image_72?: string;
  image_192?: string;
  image_512?: string;
  status_text_canonical?: string;
  team?: string;
}

interface User {
  id: string;
  team_id?: string;
  name?: string;
  deleted?: boolean;
  color?: string;
  real_name?: string;
  tz?: string;
  tz_label?: string;
  tz_offset?: number;
  profile?: UserProfile;
  is_admin?: boolean;
  is_owner?: boolean;
  is_primary_owner?: boolean;
  is_restricted?: boolean;
  is_ultra_restricted?: boolean;
  is_bot?: boolean;
  is_app_user?: boolean;
  updated?: number;
  is_email_confirmed?: boolean;
  has_2fa?: boolean;
}

interface GetUserResponse {
  ok: boolean;
  profile?: UserProfile;
  user?: User;
  error?: string;
}

interface ListUsersResponse {
  ok: boolean;
  members: User[];
  cache_ts?: number;
  response_metadata?: {
    next_cursor?: string;
  };
}

/**
 * Get a user's profile information
 * 
 * @param input - User ID and options
 * @returns User profile data
 * 
 * @example
 * ```typescript
 * // Get basic user profile
 * const profile = await getUserProfile({ user: 'U1234567890' });
 * 
 * // Get profile with labels
 * const detailed = await getUserProfile({
 *   user: 'U1234567890',
 *   include_labels: true
 * });
 * ```
 */
export async function getUserProfile(
  input: GetUserInput
): Promise<GetUserResponse> {
  return callMCPTool<GetUserResponse>('slack_get_user_profile', {
    user: input.user,
    include_labels: input.include_labels ?? false,
  });
}

/**
 * List all users in the workspace
 * 
 * @param input - Options for listing users
 * @returns List of users
 * 
 * @example
 * ```typescript
 * // Get all users
 * const users = await listUsers({});
 * 
 * // Get users with locale info
 * const withLocale = await listUsers({ include_locale: true });
 * 
 * // Paginate through users
 * const page1 = await listUsers({ limit: 50 });
 * const page2 = await listUsers({
 *   limit: 50,
 *   cursor: page1.response_metadata?.next_cursor
 * });
 * ```
 */
export async function listUsers(
  input: ListUsersInput = {}
): Promise<ListUsersResponse> {
  return callMCPTool<ListUsersResponse>('slack_list_users', {
    cursor: input.cursor,
    include_locale: input.include_locale ?? false,
    limit: input.limit ?? 100,
  });
}

/**
 * Find a user by email address
 */
export async function findUserByEmail(email: string): Promise<User | undefined> {
  const response = await listUsers({});
  return response.members.find(user => 
    user.profile?.email === email
  );
}

/**
 * Find a user by display name
 */
export async function findUserByDisplayName(name: string): Promise<User | undefined> {
  const response = await listUsers({});
  const lowerName = name.toLowerCase();
  
  return response.members.find(user => 
    user.profile?.display_name?.toLowerCase() === lowerName ||
    user.profile?.real_name?.toLowerCase() === lowerName
  );
}

/**
 * Get all active (non-deleted) users
 */
export async function getActiveUsers(): Promise<User[]> {
  const response = await listUsers({});
  return response.members.filter(user => !user.deleted);
}

/**
 * Get all bot users
 */
export async function getBotUsers(): Promise<User[]> {
  const response = await listUsers({});
  return response.members.filter(user => user.is_bot);
}

/**
 * Get all admin users
 */
export async function getAdminUsers(): Promise<User[]> {
  const response = await listUsers({});
  return response.members.filter(user => user.is_admin);
}

/**
 * Get user's current status
 */
export async function getUserStatus(userId: string): Promise<{
  text: string;
  emoji: string;
  expiration?: number;
} | null> {
  const response = await getUserProfile({ user: userId });
  
  if (response.profile) {
    return {
      text: response.profile.status_text || '',
      emoji: response.profile.status_emoji || '',
      expiration: response.profile.status_expiration,
    };
  }
  
  return null;
}