import MarkdownIt from 'markdown-it';
import { element } from './dom.ts';

const HTML_COMMENT = /<!--[\s\S]*?-->/g;

const markdown = new MarkdownIt({ html: false, linkify: true }).disable('image');

export function descriptionView(description: string): HTMLElement {
  const text = description.replace(HTML_COMMENT, '').trim();
  if (!text) return element('p', {}, 'The author wrote no description.');
  const view = element('div', { className: 'description' });
  view.innerHTML = markdown.render(text);
  for (const link of view.querySelectorAll('a')) {
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
  }
  for (const table of view.querySelectorAll('table')) {
    const frame = element('div', { className: 'table' });
    table.replaceWith(frame);
    frame.append(table);
  }
  return view;
}
