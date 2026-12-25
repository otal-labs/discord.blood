import type { ShikiTransformer } from 'shiki';

const TYPE = /(?<![\w.$"])(?:[a-z_]\w*\.)*[A-Z]\w*(?:\.[A-Z]\w*)*/g;

export interface TypeLink {
	start: number;
	end: number;
	target: string;
}

// The types a declaration mentions, found the way Blood finds a name: in its namespace, then in those around it.
export function typeLinks(code: string, namespace: string, anchors: Map<string, string>): TypeLink[] {
	const parts = namespace.split('.');
	const scopes = parts.map((_, index) => `${parts.slice(0, parts.length - index).join('.')}.`).concat('');
	const links: TypeLink[] = [];
	let lineStart = 0;
	for (const line of code.split('\n')) {
		if (!line.trimStart().startsWith('//')) {
			for (const { 0: name, index } of line.matchAll(TYPE)) {
				const before = line.slice(0, index);
				// The name being declared: after its keyword, or a variant at the start of its line.
				if (!before.trim() || /\b(struct|enum|trait|service|layer|bundle|fn|const) $/.test(before)) continue;
				const target = scopes.map((scope) => anchors.get(scope + name)).find(Boolean);
				if (target) links.push({ start: lineStart + index, end: lineStart + index + name.length, target });
			}
		}
		lineStart += line.length + 1;
	}
	return links;
}

const metaOf = (raw: string | undefined, key: string) => new RegExp(`(?:^|\\s)${key}=(\\S+)`).exec(raw ?? '')?.[1];

// Links the types in the reference's code. `anchors` is only read when there is such a block.
export const transformerTypeLinks = (anchors: () => Map<string, string>, base: string): ShikiTransformer => ({
	name: 'type-links',
	preprocess(code, options) {
		const namespace = metaOf(options.meta?.__raw, 'namespace');
		if (!namespace) return;
		options.decorations = typeLinks(code, namespace, anchors()).map(({ start, end, target }) => ({ start, end, tagName: 'a', properties: { href: base + target }, alwaysWrap: true }));
	},
	pre(node) {
		const source = metaOf(this.options.meta?.__raw, 'source');
		if (source) node.properties['data-source'] = source;
	},
});
