import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';
import { unified } from '@astrojs/markdown-remark';
import { rehypeCode, rehypeCodeDefaultOptions } from 'fumadocs-core/mdx-plugins';
import bloodGrammar from './src/grammars/blood.tmLanguage.json' with { type: 'json' };
import { transformerTypeLinks } from './src/lib/code-links';
import { codeTheme } from './src/lib/code-theme';
import { rehypeCodeCopy, transformerLanguage } from './src/lib/rehype-code-copy';
import { reference } from './src/lib/reference';
import { siteUrl } from './site';

const rehypeCodeOptions = {
	icon: false,
	langs: [{ ...bloodGrammar, name: 'blood' }],
	themes: { light: codeTheme, dark: codeTheme },
	transformers: [...(rehypeCodeDefaultOptions.transformers ?? []), transformerLanguage, transformerTypeLinks(() => reference('..').anchors, siteUrl.pathname)],
};

export default defineConfig({
	site: siteUrl.origin,
	base: siteUrl.pathname,
	trailingSlash: 'always',
	markdown: {
		syntaxHighlight: false,
		processor: unified({ syntaxHighlight: false, rehypePlugins: [[rehypeCode, rehypeCodeOptions], rehypeCodeCopy] }),
	},
	integrations: [react()],
	vite: { plugins: [tailwindcss()] },
});
