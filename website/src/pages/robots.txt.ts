import type { APIRoute } from 'astro';
import { href } from '../lib/site';

// Crawlers read this only at the root of a domain, so on GitHub Pages it does nothing until the site has its own.
export const GET: APIRoute = ({ site }) => new Response(`User-agent: *\nAllow: /\n\nSitemap: ${new URL(href('sitemap.xml'), site)}\n`);
