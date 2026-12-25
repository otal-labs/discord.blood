// Reads the public items of a Blood file, with their doc comments, as the reference shows them.

export type ItemKind = 'struct' | 'enum' | 'trait' | 'service' | 'layer' | 'bundle' | 'fn' | 'const';

export interface Item {
	kind: ItemKind;
	// Without the namespace: `Message`, `Context.reply`, `create_message`.
	name: string;
	namespace: string;
	doc: string;
	// The declaration without its body, its attributes and its private parts.
	code: string;
	line: number;
}

const DECLARATION = /^pub (?:linear |shareable )*(struct|enum|trait|service|layer|bundle|fn|const) ([A-Za-z_][\w.]*)/;

// The index after the bracket that closes the one at `from`, strings and comments aside.
function closing(text: string, from: number) {
	let depth = 0;
	for (let i = from; i < text.length; i++) {
		const char = text[i];
		if (char === '"') {
			for (i++; text[i] !== '"'; i++) if (text[i] === '\\') i++;
		} else if (char === '/' && text[i + 1] === '/') {
			i = text.indexOf('\n', i);
		} else if ('([{'.includes(char)) depth++;
		else if (')]}'.includes(char) && --depth === 0) return i + 1;
	}
	throw new Error(`Nothing closes the bracket in: ${text.slice(from, from + 80)}`);
}

// Where the body of a function or layer starts. The braces after `needs` and `fails` belong to the signature.
function bodyStart(text: string) {
	for (let i = 0; i < text.length; i++) {
		if (text[i] === '{' && !/\b(needs|fails|from)\s*$/.test(text.slice(0, i))) return i;
		if ('([{'.includes(text[i])) i = closing(text, i) - 1;
	}
	throw new Error(`No body in: ${text.slice(0, 80)}`);
}

// A type's fields as a reader needs them: what only the JSON code or the type itself uses is left out.
function publicPart(block: string) {
	const kept: string[] = [];
	let held: string[] = [];
	for (const line of block.split('\n')) {
		if (/^\s*\/\//.test(line)) {
			held.push(line);
			continue;
		}
		const shown = line.replace(/^(\s*)(?:@[\w.]+(?:\((?:"(?:\\.|[^"\\])*"|[^"()])*\))?\s*)+/, '$1');
		if (!shown.trim() && line.trim()) continue;
		if (!/^\s*priv\b/.test(shown)) kept.push(...held, shown);
		held = [];
	}
	return kept.join('\n').replace(/\n\s*\n+/g, '\n');
}

function declaration(kind: string, text: string) {
	if (kind === 'fn' || kind === 'layer') return text.slice(0, bodyStart(text)).trimEnd();
	const lineEnd = text.indexOf('\n');
	if (kind === 'const') {
		let end = lineEnd;
		for (let i = text.indexOf(' = '); i < end; i++) if ('([{'.includes(text[i])) end = Math.max(end, (i = closing(text, i)));
		return text.slice(0, end);
	}
	return publicPart(text.slice(0, closing(text, text.indexOf('{'))));
}

export function publicItems(source: string): Item[] {
	const items: Item[] = [];
	const namespace = /^namespace ([\w.]+)/m.exec(source)?.[1] ?? '';
	let doc: string[] = [];
	let inAttribute = false;
	let at = 0;
	source.split('\n').forEach((line, index) => {
		const start = at;
		at += line.length + 1;
		if (line.startsWith('///')) {
			doc.push(line.slice(3).trim());
			return;
		}
		// An attribute may take several lines, up to a bracket at the start of one.
		if (inAttribute || line.startsWith('@')) {
			inAttribute = inAttribute ? !line.startsWith(')') : /\($/.test(line);
			return;
		}
		const found = DECLARATION.exec(line);
		if (found) {
			const kind = found[1] as ItemKind;
			// A service or layer may be written with its namespace.
			const name = found[2].startsWith(`${namespace}.`) ? found[2].slice(namespace.length + 1) : found[2];
			items.push({ kind, name, namespace, doc: doc.join('\n'), code: declaration(kind, source.slice(start)), line: index + 1 });
		} else if (line.startsWith('pub ')) throw new Error(`The reference can't read line ${index + 1}: ${line}`);
		doc = [];
	});
	return items;
}
