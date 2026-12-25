import type { APIRoute } from 'astro';
import { createSearchAPI } from 'fumadocs-core/search/server';
import { structure } from 'fumadocs-core/mdx-plugins';
import { docEntries, pageName } from '../../lib/docs-content';
import { docUrl } from '../../lib/docs-tree';

// The engine takes Context.reply for one word, so its parts go beside it. The dialog shows the name from headings.json.
const withNameParts = (data: ReturnType<typeof structure>) => ({
	...data,
	headings: data.headings.map((heading) => {
		const parts = heading.content.split(/[._]|(?<=[a-z\d])(?=[A-Z])/);
		return parts.length > 1 ? { ...heading, content: `${heading.content} ${parts.join(' ')}` } : heading;
	}),
});

export const GET: APIRoute = async () => {
	const indexes = (await docEntries()).map((entry) => ({
		id: entry.id,
		url: docUrl(entry.id),
		title: pageName(entry),
		description: entry.data.description,
		structuredData: entry.id.startsWith('docs/reference/') ? withNameParts(structure(entry.body ?? '')) : structure(entry.body ?? ''),
	}));
	return createSearchAPI('advanced', { indexes }).staticGET();
};
