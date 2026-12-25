import { defineCollection } from 'astro:content';
import type { Loader } from 'astro/loaders';
import { z } from 'astro/zod';
import { homeSources, pageSources, root } from './lib/docs-source';
import { href } from './lib/site';

const markdown = (name: string, sources: (base: string) => { id: string; body: string; [key: string]: unknown }[]): Loader => ({
	name,
	async load({ store, parseData, renderMarkdown, watcher }) {
		const load = async () => {
			store.clear();
			for (const { id, body, ...fields } of sources(href())) {
				const data = await parseData({ id, data: fields });
				store.set({ id, data, body, rendered: await renderMarkdown(body) });
			}
		};
		await load();
		watcher?.add(['docs', 'README.md', 'CHANGELOG.md'].map((path) => `${root}/${path}`));
		watcher?.on('change', (path) => path.endsWith('.md') && load());
	},
});

export const collections = {
	docs: defineCollection({
		loader: markdown('docs', (base) => pageSources(base) as never),
		schema: z.object({ title: z.string(), description: z.string(), file: z.string().optional() }),
	}),
	home: defineCollection({ loader: markdown('home', homeSources), schema: z.object({}) }),
};
