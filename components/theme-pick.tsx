'use client';
import { Monitor, Moon, Sun } from 'lucide-react';
import { setTheme, useThemeChoice, type ThemeChoice } from '@/lib/theme';

const OPTIONS: { value: ThemeChoice; label: string; Icon: typeof Sun }[] = [
  { value: 'light', label: 'Light', Icon: Sun },
  { value: 'dark', label: 'Dark', Icon: Moon },
  { value: 'system', label: 'System', Icon: Monitor },
];

export function ThemePick() {
  const choice = useThemeChoice();
  return (
    <div className="theme-pick" role="group" aria-label="Theme">
      {OPTIONS.map(({ value, label, Icon }) => (
        <button key={value} type="button" aria-pressed={choice === value} onClick={() => setTheme(value)} aria-label={label} title={label}>
          <Icon size={14} aria-hidden="true" />
        </button>
      ))}
    </div>
  );
}
