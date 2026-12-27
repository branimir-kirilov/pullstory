import type { PullRequest } from '../src/types.ts';
import { element } from './dom.ts';
import { initials, timeAgo } from './format.ts';

export function headerView({
  number,
  author,
  createdAt,
  state,
}: PullRequest): HTMLElement {
  const opened = new Date(createdAt);
  const merged = state === 'MERGED' ? ', merged' : '';
  return element(
    'header',
    {},
    element('span', { className: 'avatar', ariaHidden: 'true' }, initials(author.name)),
    element(
      'div',
      {},
      element('strong', {}, author.name),
      element(
        'time',
        { dateTime: createdAt, title: opened.toLocaleString() },
        `PR ${number}, opened ${timeAgo(opened, new Date())}${merged}`,
      ),
    ),
  );
}
