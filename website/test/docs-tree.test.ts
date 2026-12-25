import { expect, test } from 'bun:test';
import { docsIndex, docsTree, docUrl } from '../src/lib/docs-tree';
import { guideGroups } from '../src/lib/sidebar';

const page = (id: string) => ({ id, title: id, description: '' });
const guides = guideGroups.flatMap(({ items }) => items).map(page);
const sections = [{ title: 'Endpoints', pages: [{ id: 'docs/reference/users' }] }, { title: 'Types', pages: [{ id: 'docs/reference/user' }] }];
const all = [page('docs'), ...guides, page('docs/reference/users'), page('docs/reference/user')];

test('a guide without a place in the sidebar stops the build instead of going missing', () => {
	expect(() => docsIndex([...all, page('docs/new-guide')], sections)).toThrow('docs/new-guide');
});

test('the folder of the open page is open, so the sidebar shows where you are', () => {
	const folders = docsTree(docsIndex(all, sections), docUrl('docs/reference/user')).children.filter((node) => node.type === 'folder');

	expect(folders.map((folder) => [folder.name, folder.defaultOpen])).toEqual([['Endpoints', false], ['Types', true]]);
});
