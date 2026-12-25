import { expect, test } from 'bun:test';
import { withLinks } from '../src/lib/docs-source';

const from = 'docs/voice.md';
const target = (link: string) => /\]\((.*)\)/.exec(withLinks(`See [it](${link}).`, from, '/base/'))![1];

test('a link that works on GitHub leads to the page here, and to GitHub for what is no page', () => {
	expect(target('rest.md#files')).toBe('/base/docs/rest/#files');
	expect(target('../discord/voice/README.md')).toBe('/base/docs/voice-package/');
	expect(target('../README.md')).toBe('/base/');
	expect(target('../examples/voice.blood')).toBe('https://github.com/otal-labs/discord.blood/blob/main/examples/voice.blood');
	expect(target('decisions.md')).toBe('https://github.com/otal-labs/discord.blood/blob/main/docs/decisions.md');
	expect(target('https://example.com/a')).toBe('https://example.com/a');
});

test('code is left alone, and a link to nothing stops the build', () => {
	const code = '```blood\nlet x = names[i](rest.md)\n```\n`a[0](rest.md)`';
	expect(withLinks(code, from, '/base/')).toBe(code);
	expect(() => withLinks('[it](gone.md)', from, '/base/')).toThrow('docs/voice.md links to gone.md');
});
