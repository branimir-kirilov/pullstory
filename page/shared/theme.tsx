import { createSignal } from 'solid-js';
import { Icon } from './icons.tsx';

type Theme = 'system' | 'light' | 'dark';

const KEY = 'pullstory-theme';

function savedTheme(): Theme {
  const saved = localStorage.getItem(KEY);
  return saved === 'light' || saved === 'dark' ? saved : 'system';
}

function applyTheme(theme: Theme): void {
  if (theme === 'system') delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = theme;
}

function themeAfter(theme: Theme): Theme {
  const isDark = matchMedia('(prefers-color-scheme: dark)').matches;
  const order: Theme[] = isDark
    ? ['system', 'light', 'dark']
    : ['system', 'dark', 'light'];
  return order[(order.indexOf(theme) + 1) % order.length] ?? 'system';
}

const [theme, setTheme] = createSignal(savedTheme());
applyTheme(theme());

function changeTheme(): void {
  const next = themeAfter(theme());
  if (next === 'system') localStorage.removeItem(KEY);
  else localStorage.setItem(KEY, next);
  applyTheme(next);
  setTheme(next);
}

export const ThemeButton = () => (
  <button
    type="button"
    class="icon"
    title={`Theme: ${theme()}`}
    aria-label={`Theme: ${theme()}`}
    onClick={changeTheme}
  >
    <Icon name={theme()} />
  </button>
);
