import { element } from './dom.ts';
import { icon } from './icons.ts';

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

export function themeButton(): HTMLButtonElement {
  const button = element('button', { type: 'button', className: 'icon' });
  const show = (theme: Theme): void => {
    applyTheme(theme);
    button.title = `Theme: ${theme}`;
    button.ariaLabel = button.title;
    button.replaceChildren(icon(theme));
  };
  button.onclick = () => {
    const theme = themeAfter(savedTheme());
    if (theme === 'system') localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, theme);
    show(theme);
  };
  show(savedTheme());
  return button;
}
