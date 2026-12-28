import { element } from './dom.ts';

export interface Screen {
  root: HTMLElement;
  title: string;
}

export const newRoot = (step: string): HTMLElement => {
  const root = element('main', { id: 'tour' });
  root.dataset.step = step;
  return root;
};

export function showScreen({ root, title }: Screen): void {
  document.title = title;
  document.querySelector('#tour')?.replaceWith(root);
}
