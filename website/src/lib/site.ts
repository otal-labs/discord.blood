export const siteName = 'discord.blood';
export const github = 'https://github.com/otal-labs/discord.blood';

// A path of this site under whatever base it is served from: href('docs/rest/') is /discord.blood/docs/rest/ on Pages.
const base = import.meta.env?.BASE_URL ?? '/';
export const href = (path = '') => `${base.replace(/\/$/, '')}/${path}`;
