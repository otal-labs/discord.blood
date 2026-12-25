import type { APIRoute, GetStaticPaths } from 'astro';
import type { CollectionEntry } from 'astro:content';
import { docEntries, pageMarkdown } from '../lib/docs-content';

export const getStaticPaths = (async () =>
	(await docEntries()).filter((entry) => entry.body).map((entry) => ({ params: { slug: entry.id }, props: { entry } }))) satisfies GetStaticPaths;

export const GET: APIRoute = ({ props, site }) =>
	new Response(pageMarkdown((props as { entry: CollectionEntry<'docs'> }).entry, site!), {
		headers: { 'Content-Type': 'text/markdown; charset=utf-8' },
	});
