// Writes the gateway payloads every library in the benchmark receives. Same input, same bytes.
import { mkdirSync, writeFileSync } from 'node:fs';

const BASE = 1100000000000000000n;
const id = (n) => String(BASE + BigInt(n));
export const GUILD = id(1);
export const CHANNEL = id(2);
export const BOT = id(3);

const user = (n) => ({
  id: id(1000 + n), username: `user${n}`, global_name: `User ${n}`, discriminator: '0',
  avatar: n.toString(16).padStart(32, 'a'), avatar_decoration_data: null, collectibles: null,
  public_flags: 0, primary_guild: null, clan: null, bot: false,
});
const member = (n) => ({
  roles: [id(100 + (n % 20)), id(100 + ((n + 7) % 20))], nick: n % 3 ? null : `Nick ${n}`, avatar: null, banner: null,
  joined_at: '2024-03-01T12:00:00.000000+00:00', premium_since: null, pending: false, mute: false, deaf: false,
  flags: 0, communication_disabled_until: null,
});
const role = (n) => ({
  id: n ? id(100 + n) : GUILD, name: n ? `Role ${n}` : '@everyone', description: null, permissions: '1071698660929',
  position: n, color: n * 1000, colors: { primary_color: n * 1000, secondary_color: null, tertiary_color: null },
  hoist: false, managed: false, mentionable: false, icon: null, unicode_emoji: null, flags: 0,
});
const channel = (n) => ({
  id: n ? id(200 + n) : CHANNEL, type: n % 5 === 4 ? 2 : 0, name: `channel-${n}`, position: n, flags: 0, parent_id: null,
  topic: 'What this channel is for', last_message_id: id(900000 + n), rate_limit_per_user: 0, nsfw: false,
  permission_overwrites: [{ id: GUILD, type: 0, allow: '0', deny: '2048' }],
});

// Libraries that cache messages drop an ID they have seen, so each message needs its own.
export const message = (n = 0, content = 'Has anyone tried the new build? It starts "twice" as fast here \u2728') => ({
  type: 0, tts: false, timestamp: '2025-06-01T12:34:56.789000+00:00', pinned: false,
  nonce: id(5000), mentions: [{ ...user(2), member: member(2) }], mention_roles: [], mention_everyone: false,
  member: member(1 + n % 900), id: id(6000 + n), flags: 0, embeds: [], edited_timestamp: null, content, components: [],
  channel_type: 0, channel_id: CHANNEL, author: user(1 + n % 900), attachments: [], guild_id: GUILD,
});
export const presence = (n = 0) => ({
  user: { id: id(1001 + n % 900) }, status: 'online', guild_id: GUILD, client_status: { desktop: 'online' }, broadcast: null,
  activities: [{
    type: 0, timestamps: { start: 1717245296000 }, state: 'In a match', details: 'Ranked', name: 'Acme Racing',
    id: 'ec0b28a579ecb4bd', created_at: 1717245296789, application_id: id(7000),
    assets: { large_image: id(7001), large_text: 'Night circuit' },
  }],
});
export const guild = (members) => ({
  id: GUILD, name: 'Acme', icon: null, splash: null, discovery_splash: null, banner: null, description: null,
  owner_id: id(1001), region: 'deprecated', afk_channel_id: null, afk_timeout: 300, system_channel_id: CHANNEL,
  system_channel_flags: 0, widget_enabled: false, widget_channel_id: null, verification_level: 1,
  default_message_notifications: 1, explicit_content_filter: 2, mfa_level: 0, nsfw_level: 0, nsfw: false,
  premium_tier: 0, premium_subscription_count: 0, premium_progress_bar_enabled: false, preferred_locale: 'en-US',
  rules_channel_id: null, public_updates_channel_id: null, safety_alerts_channel_id: null, application_id: null,
  max_members: 25000000, max_video_channel_users: 25, max_stage_video_channel_users: 50, vanity_url_code: null,
  hub_type: null, features: ['COMMUNITY', 'NEWS'], incidents_data: null, latest_onboarding_question_id: null,
  roles: Array.from({ length: 50 }, (_, n) => role(n)), emojis: [], stickers: [], soundboard_sounds: [],
  joined_at: '2024-01-01T00:00:00.000000+00:00', large: true, lazy: true, unavailable: false, member_count: members + 1,
  voice_states: [], presences: [], threads: [], stage_instances: [], guild_scheduled_events: [], embedded_activities: [],
  channels: Array.from({ length: 100 }, (_, n) => channel(n)),
  members: [
    { ...member(0), user: { ...user(0), id: BOT, username: 'acme-bot', bot: true } },
    ...Array.from({ length: members }, (_, n) => ({ ...member(n + 1), user: user(n + 1) })),
  ],
});

// Discord writes the event name and sequence before the payload.
export const dispatch = (t, s, d) => JSON.stringify({ t, s, op: 0, d });

if (import.meta.main) {
  const dir = new URL('./fixtures/', import.meta.url);
  mkdirSync(dir, { recursive: true });
  const write = (name, text) => {
    writeFileSync(new URL(name, dir), text);
    console.log(name, Buffer.byteLength(text));
  };
  write('message_create.json', dispatch('MESSAGE_CREATE', 4, message()));
  write('presence_update.json', dispatch('PRESENCE_UPDATE', 5, presence()));
  write('guild_create.json', dispatch('GUILD_CREATE', 2, guild(900)));
}
