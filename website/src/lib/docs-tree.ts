import type * as PageTree from 'fumadocs-core/page-tree';
import { href } from './site';
import { guideGroups } from './sidebar';

export interface DocPage {
	id: string;
	title: string;
	description: string;
}

export interface Group {
	label: string;
	pages: DocPage[];
}

export interface DocsIndex {
	guides: Group[];
	reference: Group[];
}

export const docUrl = (id: string) => href(`${id}/`);
const REFERENCE = 'docs/reference/';

export function docsIndex(pages: DocPage[], sections: { title: string; pages: { id: string }[] }[]): DocsIndex {
	const byId = new Map(pages.map((page) => [page.id, page]));
	const group = (label: string, ids: string[]): Group => ({
		label,
		pages: ids.map((id) => {
			const page = byId.get(id);
			if (!page) throw new Error(`src/lib/sidebar.ts lists ${id}, but there is no such page`);
			return page;
		}),
	});
	const guides = guideGroups.map(({ label, items }) => group(label, items));
	const listed = new Set(guides.flatMap(({ pages }) => pages.map(({ id }) => id)));
	const missing = pages.filter(({ id }) => id !== 'docs' && !id.startsWith(REFERENCE) && !listed.has(id));
	if (missing.length > 0) throw new Error(`src/lib/sidebar.ts has no place for ${missing.map(({ id }) => id).join(', ')}`);
	return { guides, reference: sections.map(({ title, pages }) => group(title, pages.map(({ id }) => id))) };
}

// Fumadocs opens the folder of the current page only for addresses without a trailing slash, so it's said here.
export function docsTree({ guides, reference }: DocsIndex, pathname: string): PageTree.Root {
	const row = (page: DocPage): PageTree.Node => ({ type: 'page', name: page.title, url: docUrl(page.id) });
	return {
		name: 'Docs',
		children: [
			{ type: 'page', name: 'Documentation', url: docUrl('docs') },
			...guides.flatMap((group): PageTree.Node[] => [{ type: 'separator', name: group.label }, ...group.pages.map(row)]),
			{ type: 'separator', name: 'Reference' },
			...reference.map((group): PageTree.Node => ({ type: 'folder', name: group.label, defaultOpen: group.pages.some((page) => docUrl(page.id) === pathname), children: group.pages.map(row) })),
		],
	};
}
