// The pages' text comes from the Markdown files of the repository, so the guides on GitHub and the site can't differ.
// This turns each file into a page: its title goes to the heading, and its links to the site or to GitHub.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { posix } from 'node:path';
import { reference } from './reference';
import { github } from './site';

export interface PageSource {
	id: string;
	title: string;
	description: string;
	body: string;
	// The file to edit, from the repository's root. A page of the reference has none.
	file?: string;
}

export const root = '..';

// Files that are pages without lying in docs/, and so without front matter of their own.
const elsewhere = [
	{ id: 'docs/getting-started', file: 'README.md', title: 'Getting started', description: 'Create an application, write a bot of two commands, and run it.', only: ['Before you use it', 'Your first bot'] },
	{ id: 'docs/voice-package', file: 'discord/voice/README.md', title: 'The voice package', description: 'Playing, receiving and encryption in detail, and what the package leaves out.' },
	{ id: 'docs/benchmarks', file: 'bench/README.md', title: 'Benchmarks', description: 'How the speed was measured, all results, and how to repeat them.' },
	{ id: 'changelog', file: 'CHANGELOG.md', title: 'Changelog', description: 'What each version changed.' },
];

// Notes for people who work on the library.
const UNPUBLISHED = ['docs/decisions.md'];

const read = (file: string) => readFileSync(`${root}/${file}`, 'utf8');

// The page that shows a file or folder of the repository, if there is one.
const pageOf = new Map([
	...elsewhere.map(({ file, id }) => [file, id] as const),
	['README.md', ''],
	['bench', 'docs/benchmarks'],
	['docs', 'docs'],
]);

function linkTarget(target: string, from: string, base: string) {
	if (/^([a-z]+:|#|\/)/i.test(target)) return target;
	const [path, anchor] = target.split('#');
	const file = posix.normalize(posix.join(posix.dirname(from), path)).replace(/\/$/, '');
	const hash = anchor ? `#${anchor}` : '';
	if (!existsSync(`${root}/${file}`)) throw new Error(`${from} links to ${target}, which doesn't exist`);
	const page = pageOf.get(file) ?? (file.startsWith('docs/') && !UNPUBLISHED.includes(file) ? file.replace(/\.md$/, '') : undefined);
	if (page !== undefined) return `${base}${page}${page && '/'}${hash}`;
	return `${github}/${statSync(`${root}/${file}`).isDirectory() ? 'tree' : 'blob'}/main/${file}${hash}`;
}

// Applies `change` to the text outside code, where a bracket is only a bracket.
const outsideCode = (markdown: string, change: (text: string) => string) =>
	markdown
		.split(/(^```[\s\S]*?^```$|`[^`\n]*`)/m)
		.map((part, index) => (index % 2 ? part : change(part)))
		.join('');

// `[`name`](file)` is cut by the code in it, so a target is found by the bracket before it alone.
export const withLinks = (markdown: string, from: string, base: string) =>
	outsideCode(markdown, (text) => text.replace(/\]\(([^)\s]+)\)/g, (_, target: string) => `](${linkTarget(target, from, base)})`));

const withoutTitle = (markdown: string) => markdown.replace(/^\s*# .*\n+/, '');

// The text under one `##` heading, without the heading.
export function sectionOf(markdown: string, title: string) {
	const start = markdown.indexOf(`\n## ${title}\n`);
	if (start < 0) throw new Error(`No section "${title}"`);
	const body = markdown.slice(start + title.length + 5);
	const end = body.search(/^## /m);
	return (end < 0 ? body : body.slice(0, end)).trim();
}

function frontMatter(file: string) {
	const [, head, body] = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(read(file)) ?? [];
	const value = (key: string) => new RegExp(`^${key}: (.+)$`, 'm').exec(head ?? '')?.[1];
	const title = value('title');
	const description = value('description');
	if (!title || !description) throw new Error(`${file} needs a title and a description in its front matter`);
	return { title, description, body };
}

export function pageSources(base: string): PageSource[] {
	const guides = readdirSync(`${root}/docs`)
		.map((name) => `docs/${name}`)
		.filter((file) => file.endsWith('.md') && !UNPUBLISHED.includes(file))
		.map((file) => ({ ...frontMatter(file), id: file.replace(/\.md$/, ''), file }));
	const others = elsewhere.map(({ only, ...page }) => ({
		...page,
		body: only ? only.map((title) => `## ${title}\n\n${sectionOf(read(page.file), title)}`).join('\n\n') : read(page.file),
	}));
	return [
		{ id: 'docs', title: 'Documentation', description: 'Guides for every part of the library, and a reference of everything in it.', body: '' },
		...[...guides, ...others].map((page) => ({ ...page, body: withLinks(withoutTitle(page.body), page.file, base) })),
		...reference(root).pages,
	].map((page) => ({ ...page, description: page.description.replace(/(?<=\w)'(?=\w)/g, '’') }));
}

// The parts of the README the home page shows.
export function homeSources(base: string) {
	const readme = read('README.md');
	const section = (title: string) => withLinks(sectionOf(readme, title), 'README.md', base);
	const intro = withLinks(readme.slice(0, readme.indexOf('\n## ')), 'README.md', base);
	const list = (after: string) => /(?:^- .*(?:\n  .*)*\n?)+/m.exec(intro.slice(intro.indexOf(after)))?.[0];
	const program = /^```blood\n(namespace [\s\S]*?)^```$/m.exec(section('Your first bot'))?.[1];
	const parts = { has: list('It has:'), does: list('What it does for you:'), program: program && `\`\`\`blood\n${program}\`\`\``, before: section('Before you use it'), speed: section('Speed') };
	return Object.entries(parts).map(([id, body]) => {
		if (!body) throw new Error(`The home page can't find its part "${id}" in the README`);
		return { id, body };
	});
}
