import { useMemo, type ReactNode } from 'react';
import { RootProvider } from 'fumadocs-ui/provider/astro';
import { DocsLayout } from 'fumadocs-ui/layouts/docs';
import { DocsBody, DocsPage, EditOnGitHub } from 'fumadocs-ui/layouts/docs/page';
import type { TOCItemType } from 'fumadocs-core/toc';
import { docsTree, type DocsIndex } from '../../lib/docs-tree';
import { href } from '../../lib/site';
import { wordParts } from '../../lib/word-breaks';
import { DocsHeader } from './DocsHeader';
import { PageHeading, type PageHeadingProps } from './PageHeading';
import { SearchDialog } from './SearchDialog';
import { SiteMenuLinks } from '../SiteHeader';

interface Props {
	pathname: string;
	index: DocsIndex;
	toc: TOCItemType[];
	heading: PageHeadingProps;
	editUrl?: string;
	home: boolean;
	children: ReactNode;
}

const noTitle = () => null;

// A long name breaks between its words, not inside one.
const breakable = (name: ReactNode) => (typeof name === 'string' ? wordParts(name).flatMap((part, index) => (index ? [<wbr key={index} />, part] : [part])) : name);

export function DocsApp({ pathname, index, toc, heading, editUrl, home, children }: Props) {
	const tree = useMemo(() => docsTree(index, pathname), [index, pathname]);
	const outline = useMemo(() => toc.map((item) => ({ ...item, title: breakable(item.title) })), [toc]);

	return (
		<RootProvider pathname={pathname} theme={{ enabled: false }} search={{ SearchDialog }}>
			<DocsLayout
				tree={tree}
				searchToggle={{ enabled: false }}
				themeSwitch={{ enabled: false }}
				sidebar={{ collapsible: false, footer: <SiteMenuLinks pathname={pathname} without={href('docs/')} /> }}
				slots={{ header: DocsHeader, navTitle: noTitle }}
				containerProps={{ style: { paddingTop: 'var(--site-header-height)' } }}
			>
				<DocsPage toc={outline} full={home} breadcrumb={{ enabled: false }} tableOfContent={{ single: true }}>
					<PageHeading {...heading} />
					<DocsBody>{children}</DocsBody>
					{editUrl && (
						<EditOnGitHub href={editUrl} className="self-start">
							Edit this page
						</EditOnGitHub>
					)}
				</DocsPage>
			</DocsLayout>
		</RootProvider>
	);
}
