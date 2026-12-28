import MarkdownIt from 'markdown-it';
import { Show } from 'solid-js';
import type { PullRequest } from '../../src/shared/types.ts';
import { Dialog } from './dialog.tsx';
import { readableTitle } from './format.ts';

const HTML_COMMENT = /<!--[\s\S]*?-->/g;

const markdown = new MarkdownIt({ html: false, linkify: true }).disable('image');

function fill(view: HTMLElement, text: string): void {
  view.innerHTML = markdown.render(text);
  for (const link of view.querySelectorAll('a')) {
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
  }
  for (const table of view.querySelectorAll('table')) {
    const frame = document.createElement('div');
    frame.className = 'table';
    table.replaceWith(frame);
    frame.append(table);
  }
}

function Description(props: { text: string }) {
  const text = (): string => props.text.replace(HTML_COMMENT, '').trim();
  return (
    <Show when={text()} fallback={<p>The author wrote no description.</p>}>
      <div class="description" ref={(view) => fill(view, text())} />
    </Show>
  );
}

interface DescriptionDialogProps {
  pullRequest: PullRequest;
  onClose: () => void;
}

export const DescriptionDialog = (props: DescriptionDialogProps) => (
  <Dialog title={readableTitle(props.pullRequest.title)} onClose={props.onClose}>
    <Description text={props.pullRequest.description} />
  </Dialog>
);
