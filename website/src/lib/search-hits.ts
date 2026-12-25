import type { SortedResult } from 'fumadocs-core/search';

export interface TextPart {
	text: string;
	match: boolean;
}

// A hit's markdown as the words a reader sees: no emphasis marks, link targets or code ticks; an underscore inside a
// word (deploy_list) stays.
export function plainText(markdown: string) {
	return markdown
		.replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
		.replace(/`/g, '')
		.replace(/\*\*|__|(?<!\w)[*_]|[*_](?!\w)/g, '')
		.replace(/\s+/g, ' ')
		.trim();
}

const terms = (query: string) =>
	query
		.trim()
		.split(/\s+/)
		.filter(Boolean)
		.map((term) => term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));

// Splits text into matched and unmatched runs, case-insensitively; a match runs to the end of its word (deploy → deploys).
export function markMatches(text: string, query: string): TextPart[] {
	const words = terms(query);
	if (words.length === 0) return [{ text, match: false }];
	// split with one capturing group puts every match at an odd index.
	return text
		.split(new RegExp(`((?:${words.join('|')})\\w*)`, 'i'))
		.map((part, index) => ({ text: part, match: index % 2 === 1 }))
		.filter((part) => part.text !== '');
}

// The text from a few words before the first match, so a one-line excerpt shows the match instead of the paragraph's start.
export function excerpt(text: string, query: string, lead = 4) {
	const words = terms(query);
	if (words.length === 0) return text;
	const at = text.search(new RegExp(words.join('|'), 'i'));
	if (at <= 0) return text;
	const before = text.slice(0, at).split(' ');
	if (before.length <= lead + 1) return text;
	return `…${before.slice(-lead - 1).join(' ')}${text.slice(at)}`;
}

export interface PageHits {
	page: SortedResult;
	hits: SortedResult[];
}

// How well a name answers a query: 3 is the name itself, 2 its start, 1 a part of it. `reply` is also Context.reply, and
// `create message` is create_message.
function nameScore(name: string, query: string) {
	const plain = (text: string) => text.toLowerCase().replace(/[_\s]+/g, ' ').trim();
	const wanted = plain(query);
	const names = [plain(name), plain(name.slice(name.lastIndexOf('.') + 1))];
	if (!wanted) return 0;
	return names.includes(wanted) ? 3 : names.some((part) => part.startsWith(wanted)) ? 2 : names[0].includes(wanted) ? 1 : 0;
}

const isReference = (url: string) => url.includes('/reference/');

// Results as pages with at most max hits each, one per section and the best names first. Table rows are left out, since a
// row out of its table reads as noise, and a page left with no hit stays only if its title matched. First comes the page
// of that name, then what is named so inside one, then guides before the reference.
export function groupByPage(items: SortedResult[], query: string, nameOf: (url: string) => string = () => '', max = 3): PageHits[] {
	const groups: PageHits[] = [];
	for (const item of items) {
		if (item.type === 'page') groups.push({ page: item, hits: [] });
		else if (!item.table && !groups.at(-1)?.hits.some((hit) => hit.url === item.url)) groups.at(-1)?.hits.push(item);
	}
	const words = terms(query);
	if (words.length === 0) return groups;
	const score = (hit: SortedResult) => nameScore(nameOf(hit.url), query);
	const titled = new RegExp(words.join('|'), 'i');
	const rank = ({ page, hits }: PageHits) => {
		const title = String(page.content);
		const guide = isReference(page.url) ? 0 : 1;
		if (guide && nameScore(title, query) >= 2) return 7;
		// A page of the reference is named `Channels, types`.
		if (nameScore(title.split(',')[0], query) === 3) return 6;
		const best = Math.max(0, ...hits.map(score));
		if (best >= 2) return best + 2 + guide / 2;
		return (titled.test(title) ? 2 : 0) + guide;
	};
	return groups
		.filter((group) => group.hits.length > 0 || titled.test(String(group.page.content)))
		.toSorted((a, b) => rank(b) - rank(a))
		.map(({ page, hits }) => ({ page, hits: hits.toSorted((a, b) => score(b) - score(a)).slice(0, max) }));
}
