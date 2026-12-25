import type { Element, ElementContent, Root, RootContent } from 'hast';
import type { ShikiTransformer } from 'shiki';
import { github } from './site';
import { wordParts } from './word-breaks';

// The commit the site is built from, so that a line number stays right.
const commit = process.env.GITHUB_SHA ?? 'main';

const svg = (children: ElementContent[], className: string): Element => ({
	type: 'element',
	tagName: 'svg',
	properties: { className: [className], width: 16, height: 16, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, ariaHidden: 'true' },
	children,
});
const shape = (tagName: string, properties: Element['properties']): Element => ({ type: 'element', tagName, properties, children: [] });

// The copy marks: two overlapping squares, and the check that replaces them once copied.
const copyIcon = () => svg([shape('rect', { x: 5.5, y: 5.5, width: 8, height: 8, rx: 1.5 }), shape('path', { d: 'M10.5 5.5v-2a1 1 0 0 0-1-1h-6a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2' })], 'icon-copy');
const doneIcon = () => svg([shape('path', { d: 'M3 8.5l3 3 7-7' })], 'icon-done');

// A declaration in the reference says where it is written.
const sourceLink = ({ properties }: Element): Element[] =>
	properties['data-source']
		? [{ type: 'element', tagName: 'a', properties: { className: ['code-source'], href: `${github}/blob/${commit}/${properties['data-source']}`, ariaLabel: 'Source on GitHub', title: 'Source on GitHub' }, children: [svg([shape('path', { d: 'M5 4.5 1.5 8 5 11.5M11 4.5 14.5 8 11 11.5' })], 'icon-source')] }]
		: [];

// Each highlighted block becomes a console with its copy button beside it, built into the page so it is there before
// any script runs; src/lib/code-copy.ts wires the buttons.
const wrap = (pre: Element): Element => ({
	type: 'element',
	tagName: 'div',
	properties: { className: ['code-block'] },
	children: [
		pre,
		...sourceLink(pre),
		{
			type: 'element',
			tagName: 'button',
			properties: { type: 'button', className: ['code-copy'], dataCopyCode: '', ariaLabel: 'Copy code', title: 'Copy code', disabled: true },
			children: [copyIcon(), doneIcon()],
		},
		{ type: 'element', tagName: 'span', properties: { className: ['copy-status'], role: 'status', ariaLive: 'polite', ariaAtomic: 'true' }, children: [] },
	],
});

// Shiki writes its class as a string (`class`), hast elements built elsewhere as a list (`className`).
const classes = (node: Element) => [node.properties.className, node.properties.class].flat().join(' ').split(/\s+/);

const isCodeBlock = (node: RootContent | ElementContent): node is Element => node.type === 'element' && node.tagName === 'pre' && classes(node).includes('shiki');

// A heading that is a name, and a path in the text, get places to break on a phone.
function addBreaks(node: Element) {
	const [text, ...others] = node.children;
	if (others.length > 0 || text?.type !== 'text') return;
	const isName = /^h[23]$/.test(node.tagName) && /^[\w.]+$/.test(text.value);
	const isPath = node.tagName === 'code' && text.value.includes('/');
	if (isName || isPath) node.children = wordParts(text.value).flatMap((value, index) => [...(index ? [shape('wbr', {})] : []), { type: 'text' as const, value }]);
}

// rehypeCode puts each highlighted block back as a nested root, so the walk enters roots as well as elements.
function walk(parent: Root | Element) {
	parent.children = parent.children.map((child) => {
		if (isCodeBlock(child)) return wrap(child);
		const node = child as RootContent | Root;
		if (node.type === 'element') addBreaks(node);
		if (node.type === 'element' || node.type === 'root') walk(node);
		return child;
	}) as typeof parent.children;
}

export const rehypeCodeCopy = () => (tree: Root) => walk(tree);

// Marks each block with its language, so the styles can treat shell commands apart (they wrap on a phone).
export const transformerLanguage: ShikiTransformer = {
	name: 'language',
	pre(node) {
		node.properties['data-language'] = this.options.lang;
	},
};
