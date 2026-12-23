import { useSyncExternalStore } from 'react';

export type ThemeChoice = 'auto' | 'light' | 'dark';

/** Also read by the small script in index.html, which sets the theme before the first paint. */
const KEY = 'ee:theme';
const system = window.matchMedia('(prefers-color-scheme: dark)');
const listeners = new Set<() => void>();

function read(): ThemeChoice {
  const v = localStorage.getItem(KEY);
  return v === 'light' || v === 'dark' ? v : 'auto';
}

export function applyTheme(): void {
  const choice = read();
  const dark = choice === 'dark' || (choice === 'auto' && system.matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  // The loader is blue in both themes and hands over when it goes.
  if (document.querySelector('#loader:not(.gone)')) return;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#121211' : '#f1f1ee');
}

/** Keeps the app in step with the phone when it's set to Auto. */
export function startTheme(): void {
  applyTheme();
  system.addEventListener('change', applyTheme);
  // An installed app is resumed rather than restarted, and can miss the change while it's away.
  document.addEventListener('visibilitychange', applyTheme);
}

export function setTheme(choice: ThemeChoice): void {
  if (choice === 'auto') localStorage.removeItem(KEY);
  else localStorage.setItem(KEY, choice);
  applyTheme();
  listeners.forEach((l) => l());
}

export function useThemeChoice(): ThemeChoice {
  return useSyncExternalStore((cb) => {
    listeners.add(cb);
    return () => listeners.delete(cb);
  }, read);
}
