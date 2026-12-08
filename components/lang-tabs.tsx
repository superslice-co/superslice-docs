'use client';
import { Children, isValidElement, useSyncExternalStore, type ReactNode } from 'react';
import { LANGS, type Lang } from '@/lib/live';

// One language choice for every code sample on the site, kept across pages and visits.
const KEY = 'superslice.lang';
const listeners = new Set<() => void>();
const read = (): Lang => {
  const v = localStorage.getItem(KEY);
  return LANGS.some((l) => l.id === v) ? (v as Lang) : 'curl';
};
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  window.addEventListener('storage', fn);
  return () => { listeners.delete(fn); window.removeEventListener('storage', fn); };
};

export function useLang(): [Lang, (lang: Lang) => void] {
  const lang = useSyncExternalStore(subscribe, read, () => 'curl' as const);
  return [lang, (next) => { localStorage.setItem(KEY, next); listeners.forEach((fn) => fn()); }];
}

export function LangSwitch({ className = 'segmented' }: { className?: string }) {
  const [lang, setLang] = useLang();
  return (
    <div className={className} role="group" aria-label="Language">
      {LANGS.map((l) => (
        <button key={l.id} type="button" aria-pressed={l.id === lang} onClick={() => setLang(l.id)}>{l.label}</button>
      ))}
    </div>
  );
}

/** In MDX: three code blocks, in the order of LANGS (curl, Node.js, Python). Only the chosen one shows. */
export function LangTabs({ children }: { children: ReactNode }) {
  const [lang] = useLang();
  const blocks = Children.toArray(children).filter(isValidElement);
  const shown = Math.max(0, LANGS.findIndex((l) => l.id === lang));
  return (
    <div className="lang-tabs">
      <LangSwitch />
      {blocks.map((b, i) => <div key={i} hidden={i !== shown}>{b}</div>)}
    </div>
  );
}
