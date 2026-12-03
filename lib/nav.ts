import type { Folder, Node, Root } from 'fumadocs-core/page-tree';
import { source } from './source';

/** Plain, serialisable sidebar entries: what the client shell renders. */
export type NavEntry =
  | { type: 'label'; name: string }
  | { type: 'page'; name: string; url: string }
  | { type: 'folder'; name: string; children: NavEntry[] };

export type Tab = { id: 'guides' | 'api'; label: string; url: string; entries: NavEntry[] };

const text = (n: unknown) => (typeof n === 'string' ? n : '');
// The OpenAPI plugin names its pages with a badge element, so pages fall back to their title.
const pageName = (n: { name: unknown; url: string }) =>
  text(n.name) || String(source.getPage(n.url === '/' ? [] : n.url.slice(1).split('/'))?.data.title ?? n.url);

const toEntries = (nodes: Node[]): NavEntry[] =>
  nodes.map((n): NavEntry =>
    n.type === 'separator' ? { type: 'label', name: text(n.name) }
    : n.type === 'page' ? { type: 'page', name: pageName(n), url: n.url }
    : { type: 'folder', name: text(n.name), children: toEntries(n.children) },
  );

const firstUrl = (entries: NavEntry[]): string => {
  for (const e of entries) {
    if (e.type === 'page') return e.url;
    if (e.type === 'folder') { const u = firstUrl(e.children); if (u) return u; }
  }
  return '/';
};

// The API reference is the `api` folder of the one page tree; everything else is a guide.
export function tabsOf(tree: Root): Tab[] {
  const api = tree.children.find((n): n is Folder => n.type === 'folder' && tabFor(firstUrl(toEntries(n.children))) === 'api');
  const guides = toEntries(tree.children.filter((n) => n !== api));
  const reference = toEntries(api?.children ?? []);
  return [
    { id: 'guides', label: 'Guides', url: '/', entries: guides },
    { id: 'api', label: 'API reference', url: firstUrl(reference), entries: reference },
  ];
}

export const tabFor = (url: string): Tab['id'] => (url.startsWith('/api/') ? 'api' : 'guides');
