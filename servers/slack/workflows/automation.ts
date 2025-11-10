import { listChannels, getChannelByName } from '../channels/listchannels.js';
import { postMessage } from '../messages/postMessage.js';
import { getRecentMessages } from '../messages/getHistory.js';
import { findUserByEmail } from '../users/getUser.js';

/**
 * Workflow for broadcasting a message to multiple channels
 */
export async function broadcastMessage(
  channelNames: string[],
  message: string,
  options?: {
    excludeArchived?: boolean;
    onlyIfMember?: boolean;
    addChannelMention?: boolean;
  }
): Promise<{ succeeded: string[]; failed: Array<{ channel: string; error: string }> }> {
  const succeeded: string[] = [];
  const failed: Array<{ channel: string; error: string }> = [];

  // Get all channels
  const channelsResponse = await listChannels({ 
    exclude_archived: options?.excludeArchived ?? true 
  });

  for (const channelName of channelNames) {
    try {
      const channel = channelsResponse.channels.find(ch => ch.name === channelName);
      
      if (!channel) {
        failed.push({ channel: channelName, error: 'Channel not found' });
        continue;
      }

      if (options?.onlyIfMember && !channel.is_member) {
        failed.push({ channel: channelName, error: 'Bot is not a member of this channel' });
        continue;
      }

      const text = options?.addChannelMention 
        ? `<!channel> ${message}`
        : message;

      await postMessage({
        channel: channel.id,
        text,
      });

      succeeded.push(channelName);
    } catch (error: any) {
      failed.push({ channel: channelName, error: error.message });
    }
  }

  return { succeeded, failed };
}

/**
 * Workflow for creating a digest of activity
 */
export async function createActivityDigest(
  channelId: string,
  hours: number = 24,
  options?: {
    includeReactions?: boolean;
    includeThreads?: boolean;
    topMessagesOnly?: boolean;
    maxMessages?: number;
  }
): Promise<string> {
  const messages = await getRecentMessages(channelId, hours);
  
  let digest = `# Activity Digest - Last ${hours} hours\n\n`;
  digest += `**Total Messages:** ${messages.length}\n\n`;

  // Count unique users
  const users = new Set(messages.map(m => m.user).filter(Boolean));
  digest += `**Active Users:** ${users.size}\n\n`;

  // Count threads
  if (options?.includeThreads) {
    const threads = messages.filter(m => m.reply_count && m.reply_count > 0);
    digest += `**Active Threads:** ${threads.length}\n\n`;
  }

  // Most reacted messages
  if (options?.includeReactions) {
    const withReactions = messages
      .filter(m => m.reactions && m.reactions.length > 0)
      .sort((a, b) => {
        const aCount = a.reactions?.reduce((sum, r) => sum + r.count, 0) || 0;
        const bCount = b.reactions?.reduce((sum, r) => sum + r.count, 0) || 0;
        return bCount - aCount;
      })
      .slice(0, 5);

    if (withReactions.length > 0) {
      digest += '## Top Reacted Messages\n\n';
      for (const msg of withReactions) {
        const reactionCount = msg.reactions?.reduce((sum, r) => sum + r.count, 0) || 0;
        const reactions = msg.reactions?.map(r => `:${r.name}:`).join(' ') || '';
        digest += `- "${msg.text.substring(0, 100)}..." (${reactionCount} reactions ${reactions})\n`;
      }
      digest += '\n';
    }
  }

  // Sample of messages or top messages
  const messagesToShow = options?.topMessagesOnly
    ? messages
        .filter(m => m.reactions || m.reply_count)
        .slice(0, options.maxMessages || 10)
    : messages.slice(0, options?.maxMessages || 10);

  if (messagesToShow.length > 0) {
    digest += '## Recent Activity\n\n';
    for (const msg of messagesToShow) {
      const timestamp = new Date(Number.parseFloat(msg.ts) * 1000).toLocaleString();
      digest += `**[${timestamp}]** ${msg.text.substring(0, 200)}${msg.text.length > 200 ? '...' : ''}\n`;
      if (msg.reply_count) {
        digest += `  _↳ ${msg.reply_count} replies_\n`;
      }
      digest += '\n';
    }
  }

  return digest;
}

/**
 * Workflow for user onboarding
 */
export async function onboardNewUser(
  userEmail: string,
  options?: {
    welcomeChannel?: string;
    introductionChannel?: string;
    resourceChannels?: string[];
    assignBuddy?: string;
    sendWelcomeDM?: boolean;
  }
): Promise<{ success: boolean; actions: string[]; errors: string[] }> {
  const actions: string[] = [];
  const errors: string[] = [];

  try {
    // Find the user
    const user = await findUserByEmail(userEmail);
    if (!user) {
      return { 
        success: false, 
        actions: [], 
        errors: ['User not found with email: ' + userEmail] 
      };
    }

    // Send welcome DM
    if (options?.sendWelcomeDM) {
      try {
        await postMessage({
          channel: user.id, // DM to user
          text: `Welcome to the team, <@${user.id}>! 🎉\n\nI'm here to help you get started. Here are some important resources...`,
          blocks: [
            {
              type: 'header',
              text: {
                type: 'plain_text',
                text: 'Welcome to the Team! 🎉',
              },
            },
            {
              type: 'section',
              text: {
                type: 'mrkdwn',
                text: `Hi <@${user.id}>! We're excited to have you join us.`,
              },
            },
            {
              type: 'section',
              text: {
                type: 'mrkdwn',
                text: '*Getting Started:*\n• Check out #general for team updates\n• Join #random for casual conversation\n• Visit our wiki for documentation',
              },
            },
          ],
        });
        actions.push('Sent welcome DM');
      } catch (e: any) {
        errors.push(`Failed to send DM: ${e.message}`);
      }
    }

    // Post in welcome channel
    if (options?.welcomeChannel) {
      try {
        const channel = await getChannelByName(options.welcomeChannel);
        if (channel) {
          await postMessage({
            channel: channel.id,
            text: `Everyone, please welcome our newest team member <@${user.id}>! 👋`,
          });
          actions.push(`Posted welcome in #${options.welcomeChannel}`);
        }
      } catch (e: any) {
        errors.push(`Failed to post in welcome channel: ${e.message}`);
      }
    }

    // Assign buddy
    if (options?.assignBuddy) {
      try {
        const buddy = await findUserByEmail(options.assignBuddy);
        if (buddy) {
          await postMessage({
            channel: user.id,
            text: `Your onboarding buddy is <@${buddy.id}>. They'll help you get settled in and answer any questions you might have!`,
          });
          
          // Notify the buddy
          await postMessage({
            channel: buddy.id,
            text: `Hi! You've been assigned as the onboarding buddy for <@${user.id}>. Please reach out to them and help them get started!`,
          });
          
          actions.push(`Assigned buddy: ${buddy.real_name || buddy.name}`);
        }
      } catch (e: any) {
        errors.push(`Failed to assign buddy: ${e.message}`);
      }
    }

    return {
      success: errors.length === 0,
      actions,
      errors,
    };
  } catch (error: any) {
    return {
      success: false,
      actions,
      errors: [...errors, error.message],
    };
  }
}

/**
 * Workflow for collecting feedback
 */
export async function collectFeedback(
  channelId: string,
  question: string,
  options?: {
    anonymous?: boolean;
    duration?: number; // in minutes
    reminderInterval?: number; // in minutes
    choices?: string[]; // For multiple choice
  }
): Promise<{ feedbackThreadTs: string }> {
  // Post the feedback request
  let blocks: any[] = [
    {
      type: 'header',
      text: {
        type: 'plain_text',
        text: '📊 Feedback Request',
      },
    },
    {
      type: 'section',
      text: {
        type: 'mrkdwn',
        text: question,
      },
    },
  ];

  // Add choices if provided
  if (options?.choices && options.choices.length > 0) {
    blocks.push({
      type: 'section',
      text: {
        type: 'mrkdwn',
        text: '*Options:*\n' + options.choices.map((c, i) => `${i + 1}. ${c}`).join('\n'),
      },
    });
  }

  // Add instructions
  const instructions = options?.anonymous
    ? '_Please DM me your feedback to keep it anonymous_'
    : '_Please reply in this thread with your feedback_';
  
  blocks.push({
    type: 'context',
    elements: [
      {
        type: 'mrkdwn',
        text: instructions,
      },
    ],
  });

  const response = await postMessage({
    channel: channelId,
    text: question,
    blocks,
  });

  const threadTs = response.ts;

  // Set up reminders if specified
  if (options?.duration && options?.reminderInterval) {
    const endTime = Date.now() + (options.duration * 60000);
    const interval = options.reminderInterval * 60000;

    const sendReminder = async () => {
      if (Date.now() < endTime) {
        await postMessage({
          channel: channelId,
          thread_ts: threadTs,
          text: '⏰ Reminder: Please share your feedback in this thread!',
        });
        setTimeout(sendReminder, interval);
      } else {
        await postMessage({
          channel: channelId,
          thread_ts: threadTs,
          text: '✅ Feedback collection has ended. Thank you for your responses!',
        });
      }
    };

    setTimeout(sendReminder, interval);
  }

  return { feedbackThreadTs: threadTs };
}

/**
 * Workflow for analyzing team sentiment
 */
export async function analyzeTeamSentiment(
  channelId: string,
  days: number = 7
): Promise<{
  positive: number;
  negative: number;
  neutral: number;
  topEmojis: Array<{ emoji: string; count: number }>;
  activeHours: Map<number, number>;
}> {
  const messages = await getRecentMessages(channelId, days * 24);
  
  // Simple sentiment indicators (in production, use proper NLP)
  const positiveWords = ['great', 'awesome', 'excellent', 'good', 'thanks', 'happy', 'love', 'wonderful', 'fantastic'];
  const negativeWords = ['bad', 'terrible', 'awful', 'hate', 'angry', 'frustrated', 'annoyed', 'disappointed', 'problem'];
  
  let positive = 0;
  let negative = 0;
  let neutral = 0;
  
  const emojiCounts = new Map<string, number>();
  const hourActivity = new Map<number, number>();
  
  for (const msg of messages) {
    const text = msg.text.toLowerCase();
    
    // Count sentiment
    const posCount = positiveWords.filter(w => text.includes(w)).length;
    const negCount = negativeWords.filter(w => text.includes(w)).length;
    
    if (posCount > negCount) positive++;
    else if (negCount > posCount) negative++;
    else neutral++;
    
    // Count reactions
    if (msg.reactions) {
      for (const reaction of msg.reactions) {
        emojiCounts.set(reaction.name, (emojiCounts.get(reaction.name) || 0) + reaction.count);
      }
    }
    
    // Track activity by hour
    const hour = new Date(Number.parseFloat(msg.ts) * 1000).getHours();
    hourActivity.set(hour, (hourActivity.get(hour) || 0) + 1);
  }
  
  // Get top emojis
  const topEmojis = Array.from(emojiCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([emoji, count]) => ({ emoji, count }));
  
  return {
    positive,
    negative,
    neutral,
    topEmojis,
    activeHours: hourActivity,
  };
}