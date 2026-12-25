import { expect, test } from 'bun:test';
import { typeLinks } from '../src/lib/code-links';

const anchors = new Map([
	['discord.Snowflake', 'basics/#snowflake'],
	['discord.Config', 'running/#config'],
	['discord.rest.Config', 'requests/#config'],
	['discord.rest.File', 'requests/#file'],
]);
const linked = (code: string, namespace: string) => typeLinks(code, namespace, anchors).map(({ start, end, target }) => [code.slice(start, end), target]);

test('a name means the nearest one: its own namespace before the one around it', () => {
	expect(linked('pub fn send(config: Config, to: Snowflake, files: Vec<rest.File>)', 'discord.rest')).toEqual([
		['Config', 'requests/#config'],
		['Snowflake', 'basics/#snowflake'],
		['rest.File', 'requests/#file'],
	]);
	expect(linked('pub fn run(config: Config)', 'discord')).toEqual([['Config', 'running/#config']]);
});

test('what is being declared, a variant and a comment are not links', () => {
	expect(linked('pub struct Config {\n    /// A Snowflake.\n    pub id: discord.Snowflake,\n}', 'discord')).toEqual([['discord.Snowflake', 'basics/#snowflake']]);
	expect(linked('pub enum Value {\n    Snowflake(Snowflake),\n}', 'discord')).toEqual([['Snowflake', 'basics/#snowflake']]);
});
