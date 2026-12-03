'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { AlignLeft, FileText, Hash, Search } from 'lucide-react';
import { useStaticSearch } from 'fumadocs-core/search/client';

type Row = { id: string; label: string; hint?: string; url: string; kind: 'page' | 'heading' | 'text' };
const ICON = { page: FileText, heading: Hash, text: AlignLeft };

// The dashboard's command palette (superslice-dashboard/src/console/CommandPalette.tsx), fed by the static search index.
export function SearchPalette({ open, onClose, pages }: { open: boolean; onClose: () => void; pages: { name: string; url: string; tab: string }[] }) {
  const router = useRouter();
  const { search, onSearchChange, data, isLoading } = useStaticSearch();
  const [active, setActive] = useState(0);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement as HTMLElement | null;
    onSearchChange('');
    setActive(0);
    setTimeout(() => input.current?.focus(), 0);
    return () => opener?.focus?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  if (!open) return null;

  const rows: Row[] = search.trim()
    ? (data?.items ?? []).flatMap((it) =>
        it.type === 'table' ? [] : [{ id: it.id, label: it.content, hint: it.breadcrumbs?.join(' / '), url: it.url, kind: it.type }],
      )
    : pages.map((p) => ({ id: p.url, label: p.name, hint: p.tab, url: p.url, kind: 'page' as const }));
  const pick = Math.min(active, Math.max(0, rows.length - 1));
  const go = (r: Row | undefined) => { if (!r) return; onClose(); router.push(r.url); };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((pick + 1) % Math.max(rows.length, 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((pick - 1 + rows.length) % Math.max(rows.length, 1)); }
    else if (e.key === 'Enter') { e.preventDefault(); go(rows[pick]); }
    else if (e.key === 'Escape') onClose();
    else if (e.key === 'Tab') e.preventDefault();
  };

  return (
    <div className="palette-backdrop" onMouseDown={onClose}>
      <div className="palette" role="dialog" aria-modal="true" aria-label="Search the docs" onMouseDown={(e) => e.stopPropagation()} onKeyDown={onKey}>
        <div className="palette-input">
          <Search size={16} aria-hidden="true" />
          <input ref={input} value={search} onChange={(e) => { onSearchChange(e.target.value); setActive(0); }} placeholder="Search the docs" aria-label="Search the docs" role="combobox" aria-expanded="true" aria-controls="palette-list" aria-activedescendant={rows[pick] ? `pi-${pick}` : undefined} />
          <kbd>esc</kbd>
        </div>
        <div className="palette-list" id="palette-list" role="listbox">
          <p className="palette-group">{search.trim() ? (isLoading && !data ? 'Searching…' : rows.length ? 'Results' : 'Nothing found') : 'Pages'}</p>
          {rows.map((r, i) => {
            const Icon = ICON[r.kind];
            return (
              <div key={r.id} id={`pi-${i}`} role="option" aria-selected={i === pick} className={`palette-item palette-${r.kind}`} onMouseEnter={() => setActive(i)} onClick={() => go(r)}>
                <Icon size={16} aria-hidden="true" />
                <span className="palette-label">{r.label}</span>
                {r.hint && <span className="palette-hint">{r.hint}</span>}
              </div>
            );
          })}
        </div>
        <div className="palette-foot"><span><kbd>↑</kbd><kbd>↓</kbd> move</span><span><kbd>↵</kbd> open</span><span><kbd>esc</kbd> close</span></div>
      </div>
    </div>
  );
}
