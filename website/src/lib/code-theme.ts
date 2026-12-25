import type { ThemeRegistration } from 'shiki';

// Code sits on a dark console in both modes. Each colour is at least 4.5:1 on it.
export const codeTheme: ThemeRegistration = {
	name: 'console',
	type: 'dark',
	colors: { 'editor.background': '#141110', 'editor.foreground': '#d9d3d0' },
	tokenColors: [
		{ settings: { foreground: '#d9d3d0' } },
		{ scope: ['comment', 'punctuation.definition.comment'], settings: { foreground: '#948a86' } },
		{ scope: ['keyword', 'storage'], settings: { foreground: '#ff8f96' } },
		{ scope: ['keyword.operator', 'punctuation', 'meta.brace'], settings: { foreground: '#a59b97' } },
		{ scope: ['entity.name.type', 'support.type', 'variable.other.enummember', 'entity.name.tag', 'variable.language'], settings: { foreground: '#efcf9c' } },
		{ scope: ['entity.name.function', 'support.function'], settings: { foreground: '#fbf7f5' } },
		{ scope: ['string', 'constant.character'], settings: { foreground: '#a9cb9c' } },
		{ scope: ['constant.numeric', 'constant.language'], settings: { foreground: '#f0a883' } },
		{ scope: ['entity.name.attribute', 'punctuation.definition.annotation', 'variable.interpolation', 'punctuation.section.embedded'], settings: { foreground: '#d3aede' } },
	],
};
