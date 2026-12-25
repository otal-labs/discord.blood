import { expect, test } from 'bun:test';
import type { SortedResult } from 'fumadocs-core/search';
import { excerpt, groupByPage, markMatches, plainText } from '../src/lib/search-hits';

const hit = (type: SortedResult['type'], url: string, extra: Partial<SortedResult> = {}): SortedResult => ({ id: `${type}:${url}:${extra.table ?? ''}`, type, url, content: url, ...extra });

test('a hit reads as plain words, and a function name keeps its underscore', () => {
	expect(plainText('Run **`create_message`** with [the API](/docs/api/) or *get_guild*.')).toBe('Run create_message with the API or get_guild.');
});

test('an excerpt starts a few words before the first match, so a one-line row shows it', () => {
	const text = 'Requests wait their turn for the limit of their route and after a refusal for as long as Discord says';

	expect(excerpt(text, 'discord')).toBe('…for as long as Discord says');
	expect(excerpt('As Discord says', 'discord')).toBe('As Discord says');
});

test('matches are marked case-insensitively, every term of the query', () => {
	expect(markMatches('Deploy a bot, then the bots deployed', 'deploy bot').filter((part) => part.match).map((part) => part.text)).toEqual(['Deploy', 'bot', 'bots', 'deployed']);
});

test('a page shows three sections at most, one hit each and no table rows', () => {
	const page = '/docs/voice/';
	const groups = groupByPage(
		[
			hit('page', page),
			hit('text', `${page}#play`),
			hit('text', `${page}#play`),
			hit('text', `${page}#receive`, { table: 'table-0' }),
			hit('heading', `${page}#leave`),
			hit('text', `${page}#feed`),
			hit('text', `${page}#stop`),
		],
		'opus',
	);

	expect(groups.map((group) => group.hits.map((item) => item.url))).toEqual([[`${page}#play`, `${page}#leave`, `${page}#feed`]]);
});

test('a page left with no hit stays only when its title matches', () => {
	const groups = groupByPage([hit('page', '/docs/cache/', { content: 'Cache' }), hit('page', '/docs/events/', { content: 'Events' }), hit('text', '/docs/events/#order', { table: 'table-0' })], 'cache');

	expect(groups.map((group) => group.page.url)).toEqual(['/docs/cache/']);
});

test('the guide of that name comes first, then the exact name in the reference, however many other names contain it', () => {
	const names: Record<string, string> = { '/docs/reference/a/#1': 'ReplyOptions', '/docs/reference/a/#2': 'Context.reply', '/docs/reference/b/#1': 'reply_later' };
	const results = [
		hit('page', '/docs/reference/b/', { content: 'B' }),
		hit('heading', '/docs/reference/b/#1'),
		hit('page', '/docs/reference/a/', { content: 'A' }),
		hit('heading', '/docs/reference/a/#1'),
		hit('heading', '/docs/reference/a/#2'),
		hit('page', '/docs/errors/', { content: 'Errors' }),
		hit('text', '/docs/errors/#users'),
		hit('page', '/docs/replying/', { content: 'Replying' }),
	];
	const groups = groupByPage(results, 'reply', (url) => names[url] ?? '');

	expect(groups.map((group) => group.page.url)).toEqual(['/docs/replying/', '/docs/reference/a/', '/docs/errors/', '/docs/reference/b/']);
	expect(groups[1].hits[0].url).toBe('/docs/reference/a/#2');
});
