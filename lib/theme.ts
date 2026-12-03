'use client';
import { useEffect, useState } from 'react';

// Same choice and storage key as the dashboard (superslice-dashboard/src/theme.ts).
export type ThemeChoice = 'light' | 'dark' | 'system';
const KEY = 'superslice.theme';
const media = () => window.matchMedia('(prefers-color-scheme: dark)');

const read = (): ThemeChoice => {
  try { const v = localStorage.getItem(KEY); return v === 'light' || v === 'dark' ? v : 'system'; } catch { return 'system'; }
};
const resolve = (c: ThemeChoice) => (c === 'system' ? (media().matches ? 'dark' : 'light') : c);
const apply = (c: ThemeChoice) => { document.documentElement.dataset.theme = resolve(c); };

const listeners = new Set<() => void>();
export function setTheme(c: ThemeChoice) {
  try { if (c === 'system') localStorage.removeItem(KEY); else localStorage.setItem(KEY, c); } catch { /* private window: applies for this visit */ }
  apply(c);
  listeners.forEach((l) => l());
}

export function useThemeChoice(): ThemeChoice {
  const [choice, setChoice] = useState<ThemeChoice>('system');
  useEffect(() => {
    const sync = () => { const c = read(); apply(c); setChoice(c); };
    sync();
    listeners.add(sync);
    const m = media(); m.addEventListener('change', sync);
    return () => { listeners.delete(sync); m.removeEventListener('change', sync); };
  }, []);
  return choice;
}

/** Runs before first paint so dark mode doesn't flash white. */
export const THEME_SCRIPT = `try{var t=localStorage.getItem('${KEY}');document.documentElement.dataset.theme=t==='light'||t==='dark'?t:matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}catch(e){}`;
