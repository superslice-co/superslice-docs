import type { Node, Root } from 'fumadocs-core/page-tree';

/** Plain, serialisable sidebar entries: what the client shell renders. */
export type NavEntry =
  | { type: 'label'; name: string }
  | { type: 'page'; name: string; url: string }
  | { type: 'folder'; name: string; children: NavEntry[] };

export type TabId = 'guides' | 'api' | 'shopify' | 'woocommerce';
/** `icon` is the store's logo: shop owners spot their platform's mark before they read the label. */
export type Tab = { id: TabId; label: string; url: string; entries: NavEntry[]; icon?: string };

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

// Developers read Guides and the API reference; shop owners read their store's tab and never need the other two. No-code
// tools stay in Guides: their users already work with API keys and catalogue names. With a third store, fold the store
// tabs into one Stores tab rather than growing the bar.
const under = (url: string, base: string) => url === base || url.startsWith(`${base}/`);
export const tabFor = (url: string): TabId =>
  url.startsWith('/api/') ? 'api'
  : under(url, '/shopify') ? 'shopify'
  : under(url, '/woocommerce') ? 'woocommerce'
  : 'guides';

const urlOf = (n: Node): string | undefined =>
  n.type === 'page' ? n.url : n.type === 'folder' ? (n.index?.url ?? n.children.map(urlOf).find(Boolean)) : undefined;

/** The page tree split per tab. Each tab's folder is unwrapped, and the separator above it stays out of the tab. */
function split(tree: Root): Record<TabId, Node[]> {
  const out: Record<TabId, Node[]> = { guides: [], api: [], shopify: [], woocommerce: [] };
  let labels: Node[] = [];
  for (const n of tree.children) {
    const url = urlOf(n);
    if (url === undefined) { labels.push(n); continue; }
    const id = tabFor(url);
    if (id !== 'guides' && n.type === 'folder') out[id].push(...(n.index ? [n.index] : []), ...n.children);
    else out[id].push(...labels, n);
    labels = [];
  }
  return out;
}

/** One tab's part of the tree, so Previous and Next stay inside the tab. */
export const tabTree = (tree: Root, id: TabId): Root => ({ ...tree, children: split(tree)[id] });

export function tabsOf(tree: Root): Tab[] {
  const parts = split(tree);
  const reference = foldLabels(toEntries(parts.api));
  const store = (id: TabId, label: string): Tab => {
    const entries = toEntries(parts[id]);
    return { id, label, url: firstUrl(entries), entries, icon: `/stores/${id}.svg` };
  };
  return [
    { id: 'guides', label: 'Guides', url: '/', entries: toEntries(parts.guides) },
    { id: 'api', label: 'API reference', url: firstUrl(reference), entries: reference },
    store('shopify', 'Shopify'),
    store('woocommerce', 'WooCommerce'),
  ];
}
