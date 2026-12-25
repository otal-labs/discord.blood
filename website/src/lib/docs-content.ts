import { getCollection, type CollectionEntry } from 'astro:content';
import { docsIndex, type DocPage } from './docs-tree';
import { root } from './docs-source';
import { reference } from './reference';

export const docEntries = () => getCollection('docs');

const toDocPage = ({ id, data }: CollectionEntry<'docs'>): DocPage => ({ id, title: data.title, description: data.description });

export const loadIndex = async () => docsIndex((await docEntries()).map(toDocPage), reference(root).sections);

// Channels is a page of endpoints and one of types, so a name on its own says which.
export function pageName({ id, data }: CollectionEntry<'docs'>) {
	const section = reference(root).sections.find(({ pages }) => pages.some((page) => page.id === id))?.title;
	return section ? `${data.title}, ${section === 'Library' ? 'reference' : section.toLowerCase()}` : data.title;
}

// What "Copy page" and /<page>.md give: the page under its title and lead, with links that work anywhere.
export const pageMarkdown = ({ data, body }: CollectionEntry<'docs'>, site: URL) =>
	`# ${data.title}\n\n${data.description}\n\n${(body ?? '').replace(/^```blood namespace=.*$/gm, '```blood').replace(/\]\((\/[^)\s]*)\)/g, (_, path: string) => `](${new URL(path, site)})`)}\n`;
