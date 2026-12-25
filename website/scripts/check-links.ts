// Fails if a link in the built site leads nowhere: to a page, file or heading of the site that isn't there, or to a file
// that this repository doesn't have. Other sites are not asked. Run it after `bun run build`.
import { existsSync } from 'node:fs';
import { github } from '../src/lib/site';
import { siteUrl } from '../site';

const dist = `${import.meta.dir}/../dist`;
const repository = `${import.meta.dir}/../..`;
const pages = new Map<string, { links: string[]; ids: Set<string> }>();

for await (const file of new Bun.Glob('**/*.html').scan(dist)) {
	const links: string[] = [];
	const ids = new Set<string>();
	new HTMLRewriter()
		.on('[href], [src]', { element: (element) => void links.push((element.getAttribute('href') ?? element.getAttribute('src'))!) })
		.on('[id]', { element: (element) => void ids.add(element.getAttribute('id')!) })
		.transform(await Bun.file(`${dist}/${file}`).text());
	pages.set(file, { links, ids });
}

const broken: string[] = [];
let checked = 0;
for (const [page, { links }] of pages) {
	for (const link of new Set(links)) {
		const url = new URL(link.replaceAll('&amp;', '&'), new URL(page.replace(/index\.html$/, ''), siteUrl));
		const inRepository = new RegExp(`^${github}/(?:blob|tree|edit)/[^/]+/([^#]+)`).exec(url.href)?.[1];
		if (inRepository) {
			checked++;
			if (!existsSync(`${repository}/${inRepository}`)) broken.push(`${page}: ${link}, no such file in the repository`);
			continue;
		}
		if (url.origin !== siteUrl.origin) continue;
		checked++;
		if (!url.pathname.startsWith(siteUrl.pathname)) {
			broken.push(`${page}: ${link}, outside ${siteUrl.pathname}`);
			continue;
		}
		const path = decodeURIComponent(url.pathname.slice(siteUrl.pathname.length));
		const file = path === '' || path.endsWith('/') ? `${path}index.html` : path;
		if (!existsSync(`${dist}/${file}`)) broken.push(`${page}: ${link}, no such page`);
		else if (url.hash && !pages.get(file)?.ids.has(decodeURIComponent(url.hash.slice(1)))) broken.push(`${page}: ${link}, no such heading`);
	}
}

if (pages.size === 0) throw new Error('Nothing is built');
console.log(`${checked} links on ${pages.size} pages, ${broken.length} broken`);
if (broken.length > 0) {
	console.error([...new Set(broken)].slice(0, 50).join('\n'));
	process.exit(1);
}
