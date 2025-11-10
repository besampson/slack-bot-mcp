import { callMCPTool } from '../../../src/client.js';

interface PostMessageInput {
  channel: string;
  text: string;
  thread_ts?: string;
  blocks?: any[];
  attachments?: any[];
  as_user?: boolean;
  icon_emoji?: string;
  icon_url?: string;
  link_names?: boolean;
  mrkdwn?: boolean;
  parse?: string;
  reply_broadcast?: boolean;
  unfurl_links?: boolean;
  unfurl_media?: boolean;
  username?: string;
}

interface PostMessageResponse {
  ok: boolean;
  channel: string;
  ts: string;
  message?: {
    text: string;
    username?: string;
    bot_id?: string;
    type: string;
    subtype?: string;
    ts: string;
  };
  error?: string;
}

/**
 * Post a message to a channel
 */
export async function postMessage(
  input: PostMessageInput
): Promise<PostMessageResponse> {
  return callMCPTool<PostMessageResponse>('slack_post_message', {
    channel: input.channel,
    text: input.text,
    thread_ts: input.thread_ts,
    blocks: input.blocks,
    attachments: input.attachments,
    as_user: input.as_user,
    icon_emoji: input.icon_emoji,
    icon_url: input.icon_url,
    link_names: input.link_names ?? true,
    mrkdwn: input.mrkdwn ?? true,
    parse: input.parse,
    reply_broadcast: input.reply_broadcast,
    unfurl_links: input.unfurl_links ?? true,
    unfurl_media: input.unfurl_media ?? true,
    username: input.username,
  });
}

/**
 * Send a formatted message with sections
 */
export async function sendFormattedMessage(
  channelId: string,
  title: string,
  sections: Array<{ title?: string; text: string }>,
  options?: {
    footer?: string;
    color?: string;
    threadTs?: string;
  }
): Promise<PostMessageResponse> {
  const blocks: any[] = [
    {
      type: 'header',
      text: {
        type: 'plain_text',
        text: title,
      },
    },
  ];

  for (const section of sections) {
    if (section.title) {
      blocks.push({
        type: 'section',
        text: {
          type: 'mrkdwn',
          text: `*${section.title}*\n${section.text}`,
        },
      });
    } else {
      blocks.push({
        type: 'section',
        text: {
          type: 'mrkdwn',
          text: section.text,
        },
      });
    }
  }

  if (options?.footer) {
    blocks.push({
      type: 'context',
      elements: [
        {
          type: 'mrkdwn',
          text: options.footer,
        },
      ],
    });
  }

  return postMessage({
    channel: channelId,
    text: title,
    blocks,
    thread_ts: options?.threadTs,
  });
}

/**
 * Send an interactive message with buttons
 */
export async function sendInteractiveMessage(
  channelId: string,
  text: string,
  buttons: Array<{ text: string; value: string; style?: 'primary' | 'danger' }>,
  options?: {
    title?: string;
    threadTs?: string;
  }
): Promise<PostMessageResponse> {
  const blocks: any[] = [];

  if (options?.title) {
    blocks.push({
      type: 'header',
      text: {
        type: 'plain_text',
        text: options.title,
      },
    });
  }

  blocks.push({
    type: 'section',
    text: {
      type: 'mrkdwn',
      text,
    },
  });

  blocks.push({
    type: 'actions',
    elements: buttons.map(btn => ({
      type: 'button',
      text: {
        type: 'plain_text',
        text: btn.text,
      },
      value: btn.value,
      style: btn.style,
    })),
  });

  return postMessage({
    channel: channelId,
    text: options?.title || text,
    blocks,
    thread_ts: options?.threadTs,
  });
}

/**
 * Reply to a thread
 */
export async function replyToThread(
  channelId: string,
  threadTs: string,
  text: string,
  broadcast: boolean = false
): Promise<PostMessageResponse> {
  return postMessage({
    channel: channelId,
    text,
    thread_ts: threadTs,
    reply_broadcast: broadcast,
  });
}
