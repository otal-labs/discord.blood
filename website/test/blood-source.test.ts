import { expect, test } from 'bun:test';
import { publicItems } from '../src/lib/blood-source';

const source = `namespace discord.rest

/// Sends it.
/// Twice.
pub fn send(
    body: str, // not a ) bracket
    options: Reason = Reason { why: "}" },
) -> Option<discord.Message> needs { discord.Rest } fails { discord.Error } {
    let x = { 1 }
}

/// Lost with the attribute, if that ends the comment.
@deriver(
    discord.derive,
    uses: [discord.part],
)
pub trait Choice {}

@derive(std.Json)
pub struct File {
    /// Its name.
    @std.Json(default: true) pub name: str,
    /// Only for us.
    priv at: u64 = 0,
    pub data: Vec<u8> = [],
}

pub const File.LIMITS: [u64; 2] = [
    1,
    2,
]

priv fn hidden() {}

pub shareable service discord.rest.Client { fn close() {} }
pub layer Client.Live(move config: Config): Client needs { std.sys.Net } {
    fn close() {}
}
`;
const items = publicItems(source);
const item = (name: string) => items.find((found) => found.name === name)!;

test('every public item is found, with its name relative to the namespace and the line it is on', () => {
	expect(items.map(({ kind, name, line }) => [kind, name, line])).toEqual([
		['fn', 'send', 5],
		['trait', 'Choice', 17],
		['struct', 'File', 20],
		['const', 'File.LIMITS', 28],
		['service', 'Client', 35],
		['layer', 'Client.Live', 36],
	]);
});

test('a signature ends at the body, not at the braces of a default, a string or its effects', () => {
	expect(item('send').code).toEndWith(') -> Option<discord.Message> needs { discord.Rest } fails { discord.Error }');
	expect(item('Client.Live').code).toBe('pub layer Client.Live(move config: Config): Client needs { std.sys.Net }');
});

test('a doc comment reaches its item over an attribute of several lines', () => {
	expect(item('send').doc).toBe('Sends it.\nTwice.');
	expect(item('Choice').doc).toBe('Lost with the attribute, if that ends the comment.');
});

test('private fields go together with their comments, and attributes go', () => {
	expect(item('File').code).toBe('pub struct File {\n    /// Its name.\n    pub name: str,\n    pub data: Vec<u8> = [],\n}');
});
