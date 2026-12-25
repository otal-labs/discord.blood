// Where the site is served, with the trailing slash. This one line is all a move changes: a path becomes the base of
// every link, and a domain's root has none. The deploy workflow passes the address GitHub Pages reports instead.
export const siteUrl = new URL(`${(process.env.SITE_URL ?? 'https://otal-labs.github.io/discord.blood').replace(/\/$/, '')}/`);
