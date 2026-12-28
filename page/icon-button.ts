import { element } from './dom.ts';
import { icon, type IconName } from './icons.ts';

export const iconButton = (
  name: IconName,
  label: string,
  onclick: () => void,
): HTMLButtonElement =>
  element(
    'button',
    { type: 'button', className: 'icon', ariaLabel: label, onclick },
    icon(name),
    element('span', { className: 'tip', ariaHidden: 'true' }, label),
  );

export const listButton = (goToList: () => void): HTMLButtonElement =>
  iconButton('inbox', 'All PRs', goToList);
