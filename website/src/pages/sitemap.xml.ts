import type { APIRoute } from 'astro';
import { docEntries } from '../lib/docs-content';
import { docUrl } from '../lib/docs-tree';
import { href } from '../lib/site';
import { sitemapXml } from '../lib/sitemap';

export const GET: APIRoute = async ({ site }) => new Response(sitemapXml(site!, [href(), ...(await docEntries()).map(({ id }) => docUrl(id))]), { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
