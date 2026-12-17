'use client';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ChevronRight, LayoutDashboard, LifeBuoy, Menu, Search, X } from 'lucide-react';
import type { NavEntry, Tab } from '@/lib/nav';
import { CookieSettings } from './analytics';
import { SearchPalette } from './search-palette';
import { Social } from './social';
import { ThemePick } from './theme-pick';

const CONSOLE = 'https://app.superslice.co';
const SUPPORT = 'mailto:hello@superslice.co';

const pagesOf = (entries: NavEntry[]): { name: string; url: string }[] =>
  entries.flatMap((e) => (e.type === 'page' ? [e] : e.type === 'folder' ? pagesOf(e.children) : []));

export function Shell({ tabs, active, url, children }: { tabs: Tab[]; active: Tab['id']; url: string; children: ReactNode }) {
  const [menu, setMenu] = useState(false);
  const [searching, setSearching] = useState(false);
  const filter = useRef<HTMLInputElement>(null);
  const tab = tabs.find((t) => t.id === active) ?? tabs[0];
  const allPages = useMemo(() => tabs.flatMap((t) => pagesOf(t.entries).map((p) => ({ ...p, tab: t.label }))), [tabs]);
  const closeSearch = useCallback(() => setSearching(false), []);

  useEffect(() => setMenu(false), [url]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setSearching(true); return; }
      const t = e.target as HTMLElement;
      if (e.key !== '/' || e.metaKey || e.ctrlKey || t.closest('input, textarea, [contenteditable], [role=dialog]')) return;
      e.preventDefault();
      setMenu(true);
      filter.current?.focus();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="docs" data-menu={menu || undefined}>
      <header className="topbar">
        <Link href="/" className="side-brand" aria-label="Superslice docs home">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/superslice-horizontal-black.svg" alt="Superslice" className="logo" />
          <span className="docs-chip">docs</span>
        </Link>
        <nav className="tabs" aria-label="Sections">
          {tabs.map((t) => (
            <Link key={t.id} href={t.url} className="tab" aria-current={t.id === active ? 'page' : undefined}><TabIcon tab={t} />{t.label}</Link>
          ))}
        </nav>
        <div className="top-actions">
          <button className="top-search" onClick={() => setSearching(true)}>
            <Search size={15} aria-hidden="true" /><span>Search…</span><kbd>⌘K</kbd>
          </button>
          <a className="top-btn" href={SUPPORT}><LifeBuoy size={15} aria-hidden="true" /><span>Support</span></a>
          <a className="top-btn" href={CONSOLE}><LayoutDashboard size={15} aria-hidden="true" /><span>Console</span></a>
          <button className="top-btn menu-btn" aria-expanded={menu} aria-controls="sidebar" aria-label={menu ? 'Close menu' : 'Open menu'} onClick={() => setMenu(!menu)}>
            {menu ? <X size={16} aria-hidden="true" /> : <Menu size={16} aria-hidden="true" />}
          </button>
        </div>
      </header>

      <aside className="sidebar" id="sidebar">
        <nav className="segmented side-tabs" aria-label="Sections">
          {tabs.map((t) => (
            <Link key={t.id} href={t.url} aria-current={t.id === active ? 'page' : undefined}><TabIcon tab={t} />{t.label}</Link>
          ))}
        </nav>
        <Sidebar tab={tab} url={url} filterRef={filter} />
        <div className="side-bottom">
          <Social />
          <ThemePick />
          <CookieSettings />
        </div>
      </aside>

      <main className="docs-main">{children}</main>
      <SearchPalette open={searching} onClose={closeSearch} pages={allPages} />
    </div>
  );
}

// The label names the store, so the logo is decoration for screen readers.
const TabIcon = ({ tab }: { tab: Tab }) => (tab.icon ? <img className="tab-icon" src={tab.icon} alt="" width={15} height={15} /> : null);

function Sidebar({ tab, url, filterRef }: { tab: Tab; url: string; filterRef: React.RefObject<HTMLInputElement | null> }) {
  const [q, setQ] = useState('');
  const needle = q.trim().toLowerCase();
  const matches = needle ? pagesOf(tab.entries).filter((p) => p.name.toLowerCase().includes(needle)) : [];
  return (
    <>
      <div className="side-filter">
        <Search size={14} aria-hidden="true" />
        <input ref={filterRef} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === 'Escape') { setQ(''); e.currentTarget.blur(); } }} placeholder="Filter sidebar" aria-label="Filter sidebar" />
        <kbd>/</kbd>
      </div>
      <nav className="side-nav" aria-label={tab.label}>
        {needle ? (
          matches.length ? matches.map((p) => <Item key={p.url} name={p.name} href={p.url} current={p.url === url} />) : <p className="side-empty">No page matches.</p>
        ) : (
          <Entries entries={tab.entries} url={url} />
        )}
      </nav>
    </>
  );
}

function Entries({ entries, url }: { entries: NavEntry[]; url: string }) {
  return entries.map((e, i) =>
    e.type === 'label' ? <p key={`l${i}`} className="nav-label">{e.name}</p>
    : e.type === 'page' ? <Item key={e.url} name={e.name} href={e.url} current={e.url === url} />
    : <Group key={`f${i}`} entry={e} url={url} />,
  );
}

function Group({ entry, url }: { entry: Extract<NavEntry, { type: 'folder' }>; url: string }) {
  const holdsCurrent = pagesOf(entry.children).some((p) => p.url === url);
  return (
    <details className="nav-folder" open={holdsCurrent || undefined}>
      <summary className="nav-item"><span>{entry.name}</span><ChevronRight size={14} aria-hidden="true" className="chev" /></summary>
      <div className="nav-folder-items"><Entries entries={entry.children} url={url} /></div>
    </details>
  );
}

function Item({ name, href, current }: { name: string; href: string; current: boolean }) {
  const op = /^(GET|POST|PUT|PATCH|DELETE) (\S+)$/.exec(name);
  return (
    <Link href={href} className="nav-item" aria-current={current ? 'page' : undefined}>
      {op ? <><span className={`verb verb-${op[1].toLowerCase()}`}>{op[1]}</span><code className="nav-path">{op[2].replace(/^\/v1/, '').split('/').slice(1).map((part, i) => <span key={i}>/{part}<wbr /></span>)}</code></> : <span>{name}</span>}
    </Link>
  );
}
