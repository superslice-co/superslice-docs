import type { Folder, Node, Root } from 'fumadocs-core/page-tree';

/** Plain, serialisable sidebar entries: what the client shell renders. */
export type NavEntry =
  | { type: 'label'; name: string }
  | { type: 'page'; name: string; url: string }
  | { type: 'folder'; name: string; children: NavEntry[] };

export type Tab = { id: 'guides' | 'api'; label: string; url: string; entries: NavEntry[] };

const text = (n: unknown) => (typeof n === 'string' ? n : '');

const toEntries = (nodes: Node[]): NavEntry[] =>
  nodes.map((n): NavEntry =>
    n.type === 'separator' ? { type: 'label', name: text(n.name) }
    : n.type === 'page' ? { type: 'page', name: text(n.name), url: n.url }
    : { type: 'folder', name: text(n.name), children: toEntries(n.index ? [n.index, ...n.children] : n.children) },
  );

const firstUrl = (entries: NavEntry[]): string => {
  for (const e of entries) {
    if (e.type === 'page') return e.url;
    if (e.type === 'folder') { const u = firstUrl(e.children); if (u) return u; }
  }
  return '/';
};

// Each "---Group---" label and the pages under it become one collapsible folder.
const foldLabels = (entries: NavEntry[]): NavEntry[] =>
  entries.reduce<NavEntry[]>((out, e) => {
    const last = out.at(-1);
    if (e.type === 'label') out.push({ type: 'folder', name: e.name, children: [] });
    else if (last?.type === 'folder') last.children.push(e);
    else out.push(e);
    return out;
  }, []);

// The API reference is the `api` folder of the one page tree; everything else is a guide.
export function tabsOf(tree: Root): Tab[] {
  const api = tree.children.find((n): n is Folder => n.type === 'folder' && tabFor(firstUrl(toEntries(n.children))) === 'api');
  const guides = toEntries(tree.children.filter((n) => n !== api));
  const reference = foldLabels(toEntries(api?.children ?? []));
  return [
    { id: 'guides', label: 'Guides', url: '/', entries: guides },
    { id: 'api', label: 'API reference', url: firstUrl(reference), entries: reference },
  ];
}

export const tabFor = (url: string): Tab['id'] => (url.startsWith('/api/') ? 'api' : 'guides');
