import { element } from './dom.ts';

export interface Dialog {
  node: HTMLDialogElement;
  open: (title: string, ...content: Node[]) => void;
}

export function createDialog(): Dialog {
  const heading = element('h2');
  const body = element('div', { className: 'body' });
  const close = element('button', { type: 'button', className: 'link' }, 'Close');
  const node = element('dialog', {}, element('header', {}, heading, close), body);
  close.onclick = () => node.close();
  return {
    node,
    open: (title, ...content) => {
      heading.textContent = title;
      body.replaceChildren(...content);
      if (!node.open) node.showModal();
      node.scrollTop = 0;
    },
  };
}
