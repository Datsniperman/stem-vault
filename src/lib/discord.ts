import { REST } from '@discordjs/rest';
import { Routes } from 'discord-api-types/v10';
import fs from 'fs';
import path from 'path';
import os from 'os';
import { execSync } from 'child_process';

function getDiscordClient(): REST {
  const token = (process.env.DISCORD_BOT_TOKEN || '').trim().replace(/^["']|["']$/g, '');
  return new REST({ version: '10' }).setToken(token);
}

export const GUILD_ID = (process.env.DISCORD_GUILD_ID || '').trim().replace(/^["']|["']$/g, '');
export const MULTITRACK_CHANNEL_ID = (process.env.DISCORD_MULTITRACKS_CHANNEL_ID || '1565366257996275847').trim().replace(/^["']|["']$/g, '');
export const MIXES_CHANNEL_ID = (process.env.DISCORD_MIXES_CHANNEL_ID || '1566216856115609610').trim().replace(/^["']|["']$/g, '');
export const SESSIONS_CHANNEL_ID = (process.env.DISCORD_SESSIONS_CHANNEL_ID || '1577150803024678982').trim().replace(/^["']|["']$/g, '');
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.mixingvault.com').trim().replace(/\/+$/, '').replace(/^["']|["']$/g, '');

export interface StemAnnouncementPayload {
  stemId: string;
  title: string;
  artist?: string;
  bpm?: number | null;
  key?: string | null;
  trackCount?: number | null;
  totalSize?: string | null;
  tracksPreview?: string | null;
  downloadUrl: string;
  dawTemplateUrl?: string | null;
  uploaderHandle: string;
  discordId?: string | null;
}

export async function announceMultitrack(payload: StemAnnouncementPayload): Promise<{
  messageId: string | null;
  threadId: string | null;
}> {
  const token = (process.env.DISCORD_BOT_TOKEN || '').trim().replace(/^["']|["']$/g, '');
  const channelId = (process.env.DISCORD_MULTITRACKS_CHANNEL_ID || MULTITRACK_CHANNEL_ID || '1565366257996275847').trim().replace(/^["']|["']$/g, '');

  if (!token || !channelId) {
    console.warn('[Discord] Bot token or multitracks channel ID not set. Skipping Discord announcement.');
    return { messageId: null, threadId: null };
  }

  const client = getDiscordClient();
  const engineerMention = payload.discordId ? `<@${payload.discordId}>` : `**${payload.uploaderHandle}**`;

  try {
    const actionButtons: any[] = [
      {
        type: 2, // Button
        style: 5, // Link
        label: 'Open in Mixing Vault',
        url: payload.downloadUrl,
      },
      {
        type: 2,
        style: 5,
        label: 'Submit Your Mix',
        url: `${SITE_URL}/mixes?multi_id=${payload.stemId}`,
      },
    ];

    if (payload.dawTemplateUrl) {
      actionButtons.push({
        type: 2,
        style: 5,
        label: 'DAW Template',
        url: payload.dawTemplateUrl,
      });
    }

    const fields: any[] = [];
    if (payload.artist) {
      fields.push({ name: 'Church / Artist', value: payload.artist, inline: true });
    }
    if (payload.key) {
      fields.push({ name: 'Key', value: payload.key, inline: true });
    }
    if (payload.bpm) {
      fields.push({ name: 'BPM', value: String(payload.bpm), inline: true });
    }
    if (payload.trackCount) {
      fields.push({ name: 'Channels', value: `${payload.trackCount} Tracks`, inline: true });
    }
    if (payload.totalSize) {
      fields.push({ name: 'Archive Size', value: payload.totalSize, inline: true });
    }
    if (payload.tracksPreview) {
      fields.push({ name: 'Included Stems', value: payload.tracksPreview, inline: false });
    }

    // 1. Post Embed with Link Buttons to multitrack-releases channel (1565366257996275847)
    const message = (await client.post(Routes.channelMessages(channelId), {
      body: {
        content: 'New Multitracks:',
        embeds: [
          {
            title: `Multitrack Pack: ${payload.title}`,
            description: `Uploaded by: ${engineerMention}`,
            color: 0x00ffaa,
            fields,
            footer: { text: 'The Mixing Vault - Download stems and post your mix for feedback!' },
          },
        ],
        components: [
          {
            type: 1,
            components: actionButtons,
          },
        ],
      },
    })) as { id: string };

    // 2. Start a Public Feedback Thread under that announcement
    let threadId = message.id;
    try {
      const thread = (await client.post(Routes.threads(channelId, message.id), {
        body: {
          name: `Mix Feedback: ${payload.title}`,
          auto_archive_duration: 10080, // 7 days
        },
      })) as { id: string };
      threadId = thread.id;

      // 3. Post a Welcome/Instruction message inside the new thread
      await client.post(Routes.channelMessages(thread.id), {
        body: {
          content: `Welcome to the feedback thread for **${payload.title}**!\nWhen members submit a mix on the site, their mix details and audio will drop here. Reply directly to any mix to share feedback and time-stamped tips!`,
        },
      });
    } catch (threadErr: any) {
      console.warn('[Discord] Could not spawn thread under announcement:', threadErr?.message);
    }

    return {
      messageId: message.id,
      threadId,
    };
  } catch (error: any) {
    console.error('[Discord] Error in announceMultitrack:', error);
    return { messageId: null, threadId: null };
  }
}

export interface SessionAnnouncementPayload {
  sessionId: string;
  title: string;
  description?: string | null;
  presenter?: string | null;
  durationSeconds?: number | null;
  thumbnailUrl?: string | null;
  requiredTier?: string | null;
  uploaderHandle: string;
  discordId?: string | null;
}

function formatSessionDuration(seconds?: number | null): string | null {
  if (!seconds || seconds <= 0) return null;
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export async function announceSession(payload: SessionAnnouncementPayload): Promise<{
  messageId: string | null;
  threadId: string | null;
}> {
  const token = (process.env.DISCORD_BOT_TOKEN || '').trim().replace(/^["']|["']$/g, '');
  const channelId = (process.env.DISCORD_SESSIONS_CHANNEL_ID || SESSIONS_CHANNEL_ID || '1577150803024678982').trim().replace(/^["']|["']$/g, '');

  if (!token || !channelId) {
    console.warn('[Discord] Bot token or sessions channel ID not set. Skipping Discord session announcement.');
    return { messageId: null, threadId: null };
  }

  const client = getDiscordClient();
  const engineerMention = payload.discordId ? `<@${payload.discordId}>` : `**${payload.uploaderHandle}**`;
  const sessionUrl = `${SITE_URL}/sessions/${payload.sessionId}`;

  try {
    const fields: any[] = [];
    if (payload.presenter) {
      fields.push({ name: 'Presenter', value: payload.presenter, inline: true });
    }
    const durationText = formatSessionDuration(payload.durationSeconds);
    if (durationText) {
      fields.push({ name: 'Duration', value: durationText, inline: true });
    }
    fields.push({
      name: 'Access',
      value: payload.requiredTier ? `${payload.requiredTier} Members` : 'All Access Members',
      inline: true,
    });
    fields.push({ name: 'Uploaded by', value: engineerMention, inline: true });

    const descParts: string[] = [];
    if (payload.description && payload.description.trim()) {
      const trimmed = payload.description.trim();
      descParts.push(trimmed.length > 350 ? `${trimmed.slice(0, 347)}...` : trimmed);
    }

    const embed: any = {
      title: `Session: ${payload.title}`,
      url: sessionUrl,
      description: descParts.length > 0 ? descParts.join('\n\n') : `New recorded session uploaded by ${engineerMention}.`,
      color: 0x10b981,
      fields,
      footer: { text: 'The Mixing Vault - Watch the session and join the discussion!' },
    };

    if (payload.thumbnailUrl && /^https?:\/\//i.test(payload.thumbnailUrl)) {
      embed.image = { url: payload.thumbnailUrl };
    }

    // 1. Post Embed with Link Button to sessions channel (1577150803024678982)
    const message = (await client.post(Routes.channelMessages(channelId), {
      body: {
        content: 'New Recorded Session:',
        embeds: [embed],
        components: [
          {
            type: 1,
            components: [
              {
                type: 2,
                style: 5,
                label: 'Watch on Mixing Vault',
                url: sessionUrl,
              },
            ],
          },
        ],
      },
    })) as { id: string };

    // 2. Start a Public Discussion Thread under that announcement
    let threadId = message.id;
    try {
      const thread = (await client.post(Routes.threads(channelId, message.id), {
        body: {
          name: `Session Discussion: ${payload.title}`.slice(0, 100),
          auto_archive_duration: 10080, // 7 days
        },
      })) as { id: string };
      threadId = thread.id;

      // 3. Post a Welcome/Instruction message inside the new thread
      await client.post(Routes.channelMessages(thread.id), {
        body: {
          content: `Welcome to the discussion thread for **${payload.title}**!\nShare your thoughts, ask questions, and discuss techniques from this session here.`,
        },
      });
    } catch (threadErr: any) {
      console.warn('[Discord] Could not spawn thread under session announcement:', threadErr?.message);
    }

    return {
      messageId: message.id,
      threadId,
    };
  } catch (error: any) {
    console.error('[Discord] Error in announceSession:', error);
    return { messageId: null, threadId: null };
  }
}

export interface MixAnnouncementPayload {
  mixId: string;
  title: string;
  format: string;
  publicUrl: string;
  uploaderName: string;
  discordId?: string | null;
  multiTitle?: string | null;
  threadId?: string | null;
  isSundayReview?: boolean;
}

function prepareDiscordAudio(buffer: Buffer, originalExt: string, title: string): { data: Buffer; name: string } | null {
  const safeTitle = (title || 'mix').replace(/[^a-zA-Z0-9_-]/g, '_');
  const ext = (originalExt || 'wav').toLowerCase().replace(/^\./, '');
  const MAX_DISCORD_BYTES = 100 * 1024 * 1024; // 100 MB for Tier 3 boosted guild

  if (buffer.length <= MAX_DISCORD_BYTES) {
    return { data: buffer, name: `${safeTitle}.${ext}` };
  }

  // File exceeds 100 MB, transcode to 320kbps MP3 preview for Discord native player
  const ffmpegPath = fs.existsSync('C:\\Program Files\\Jellyfin\\Server\\ffmpeg.exe')
    ? 'C:\\Program Files\\Jellyfin\\Server\\ffmpeg.exe'
    : 'ffmpeg';

  const tmpIn = path.join(os.tmpdir(), `mix_${Date.now()}_in.${ext}`);
  const tmpOut = path.join(os.tmpdir(), `mix_${Date.now()}_out.mp3`);

  try {
    fs.writeFileSync(tmpIn, buffer);
    execSync(`"${ffmpegPath}" -y -i "${tmpIn}" -b:a 320k "${tmpOut}"`, { stdio: 'ignore' });
    if (fs.existsSync(tmpOut)) {
      const outBuf = fs.readFileSync(tmpOut);
      return { data: outBuf, name: `${safeTitle}.mp3` };
    }
  } catch (err) {
    console.warn('[Discord] Transcode to MP3 failed:', err);
  } finally {
    try { if (fs.existsSync(tmpIn)) fs.unlinkSync(tmpIn); } catch (e) {}
    try { if (fs.existsSync(tmpOut)) fs.unlinkSync(tmpOut); } catch (e) {}
  }

  return null;
}

export async function announceMix(payload: MixAnnouncementPayload): Promise<string | null> {
  const channelId = (process.env.DISCORD_MIXES_CHANNEL_ID || MIXES_CHANNEL_ID || '1566216856115609610').trim().replace(/^["']|["']$/g, '');
  if (!process.env.DISCORD_BOT_TOKEN) {
    console.warn('[Discord] Bot token not set. Skipping mix announcement.');
    return null;
  }

  const client = getDiscordClient();
  const engineerMention = payload.discordId ? `<@${payload.discordId}>` : `**${payload.uploaderName}**`;
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.mixingvault.com').trim().replace(/\/+$/, '').replace(/^["']|["']$/g, '');
  const guildId = (GUILD_ID || process.env.NEXT_PUBLIC_DISCORD_GUILD_ID || '1488266305743360252').trim().replace(/^["']|["']$/g, '');
  const threadUrl = payload.threadId ? `https://discord.com/channels/${guildId}/${payload.threadId}` : null;

  // If posting to a thread, ensure it's not archived
  if (payload.threadId) {
    try {
      await client.patch(Routes.channel(payload.threadId), { body: { archived: false } });
    } catch {}
  }

  try {
    const baseButtons: any[] = [
      {
        type: 2, // Button
        style: 5, // Link
        label: 'View on Mixing Vault',
        url: `${siteUrl}/mixes`,
      },
    ];

    const channelButtons: any[] = threadUrl
      ? [
          ...baseButtons,
          {
            type: 2, // Button
            style: 5, // Link
            label: 'View Song Thread',
            url: threadUrl,
          },
        ]
      : baseButtons;

    const baseFields: any[] = [
      { name: 'Uploaded by', value: engineerMention, inline: true },
      { name: 'Format', value: payload.format || 'WAV', inline: true },
    ];
    if (payload.multiTitle) {
      baseFields.push({ name: 'Multitrack Song', value: payload.multiTitle, inline: true });
    }
    if (payload.isSundayReview) {
      baseFields.push({
        name: 'Review Status',
        value: 'Sunday Mix Review (Requested personalized feedback from Jared & pros)',
        inline: false,
      });
    }

    const channelFields: any[] =
      payload.threadId && threadUrl
        ? [
            ...baseFields,
            {
              name: 'Song Thread',
              value: `<#${payload.threadId}> ([Open Thread](${threadUrl}))`,
              inline: false,
            },
          ]
        : baseFields;

    // 1. Fetch audio file from R2 so Discord can render its native waveform player
    const files: any[] = [];
    try {
      if (payload.publicUrl) {
        const audioRes = await fetch(payload.publicUrl);
        if (audioRes.ok) {
          const arrayBuf = await audioRes.arrayBuffer();
          const rawBuffer = Buffer.from(arrayBuf);
          if (rawBuffer.length > 0) {
            const prepared = prepareDiscordAudio(rawBuffer, payload.format || 'wav', payload.title);
            if (prepared) {
              files.push(prepared);
            }
          }
        }
      }
    } catch (attachErr) {
      console.warn('[Discord] Could not download mix audio for attachment:', attachErr);
    }

    // 2. Post the Announcement Embed with the audio file attachment directly attached
    const embedTitle = payload.isSundayReview
      ? `[Sunday Mix Review] ${payload.title}`
      : `Mix: ${payload.title}`;

    const buildBody = (fields: any[], components: any[]) => ({
      content: payload.isSundayReview ? 'New Sunday Mix Review Submitted' : 'New Mix',
      embeds: [
        {
          title: embedTitle,
          description: payload.multiTitle
            ? `Song: **${payload.multiTitle}**\nUploaded by: ${engineerMention}`
            : `Uploaded by: ${engineerMention}`,
          color: payload.isSundayReview ? 0xa855f7 : 0x5865f2,
          fields,
          footer: {
            text: payload.isSundayReview
              ? 'The Mixing Vault - Sunday Mix Review Queue'
              : 'The Mixing Vault - Listen and leave your critique!',
          },
        },
      ],
      components: [
        {
          type: 1,
          components,
        },
      ],
    });

    let primaryMessageId: string | null = null;

    // Post to song-specific thread if provided
    if (payload.threadId && payload.threadId !== channelId) {
      const threadMsg = (await client.post(Routes.channelMessages(payload.threadId), {
        body: buildBody(baseFields, baseButtons),
        files,
      })) as { id: string };
      primaryMessageId = threadMsg.id;
    }

    // Always post to the main mixes channel (1566216856115609610), including thread link if song-specific
    const channelMsg = (await client.post(Routes.channelMessages(channelId), {
      body: buildBody(channelFields, channelButtons),
      files,
    })) as { id: string };

    return primaryMessageId || channelMsg.id;
  } catch (error: any) {
    console.error('[Discord] Error in announceMix:', error);
    return null;
  }
}

export async function postMixToThread(
  threadId: string,
  mix: {
    songName: string;
    artist: string;
    key: string;
    bpm: number;
    mixUrl: string;
    notes?: string;
    submitterHandle: string;
    discordId?: string;
  }
): Promise<string | null> {
  if (!process.env.DISCORD_BOT_TOKEN) {
    console.warn('[Discord] Bot token not set. Skipping mix thread post.');
    return null;
  }

  const client = getDiscordClient();
  const engineerMention = mix.discordId ? `<@${mix.discordId}>` : mix.submitterHandle;

  // Unarchive thread if Discord automatically closed it
  try {
    await client.patch(Routes.channel(threadId), { body: { archived: false } });
  } catch {}

  try {
    const post = (await client.post(Routes.channelMessages(threadId), {
      body: {
        content: `**New Mix Submitted by ${engineerMention}!**`,
        embeds: [
          {
            title: `Mix: ${mix.songName}`,
            description: mix.artist ? `Original Artist: **${mix.artist}**` : undefined,
            color: 0x5865f2,
            fields: [
              { name: 'Musical Key', value: mix.key, inline: true },
              { name: 'BPM', value: `${mix.bpm}`, inline: true },
              { name: 'Mix Link (Drive/Dropbox)', value: `[Listen to Mix](${mix.mixUrl})`, inline: false },
              ...(mix.notes ? [{ name: 'Mix Notes & Gear', value: mix.notes, inline: false }] : []),
            ],
            footer: { text: 'Reply to this message with time-stamped critiques and tips!' },
          },
        ],
      },
    })) as { id: string };

    return post.id;
  } catch (error: any) {
    console.error('[Discord] Error in postMixToThread:', error);
    return null;
  }
}

export async function fetchGuildMember(discordUserId: string) {
  if (!process.env.DISCORD_BOT_TOKEN || !GUILD_ID) {
    return null;
  }

  const client = getDiscordClient();
  try {
    const member = (await client.get(Routes.guildMember(GUILD_ID, discordUserId))) as any;
    return member;
  } catch (error: any) {
    if (error.status === 404 || error.code === 10007) {
      return 404;
    }
    console.error('[Discord] Error fetching guild member:', error);
    return null;
  }
}
