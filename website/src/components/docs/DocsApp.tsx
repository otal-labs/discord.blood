import { useMemo, type ReactNode } from 'react';
import { RootProvider } from 'fumadocs-ui/provider/astro';
import { DocsLayout } from 'fumadocs-ui/layouts/docs';
import { DocsBody, DocsPage, EditOnGitHub } from 'fumadocs-ui/layouts/docs/page';
import type { TOCItemType } from 'fumadocs-core/toc';
import { docsTree, type DocsIndex } from '../../lib/docs-tree';
import { href } from '../../lib/site';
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

export function DocsApp({ pathname, index, toc, heading, editUrl, home, children }: Props) {
	const tree = useMemo(() => docsTree(index), [index]);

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
				<DocsPage toc={toc} full={home} breadcrumb={{ enabled: false }} tableOfContent={{ single: true }}>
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
