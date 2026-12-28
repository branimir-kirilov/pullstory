import type { ListedPullRequest } from '../src/review.ts';
import type { Account, CheckResult } from '../src/types.ts';
import { element } from './dom.ts';
import { countOf, formatNumber, timeAgo } from './format.ts';
import { icon } from './icons.ts';
import type { ReviewQueue } from './review-queue.ts';
import { newRoot } from './screen.ts';
import { themeButton } from './theme.ts';
import { VERDICTS } from './verdicts.ts';

interface Row {
  item: ListedPullRequest;
  isStarted: boolean;
  open: () => void;
}

const INBOX = 'https://github.com/pulls';

const CHECKS: Record<CheckResult, string> = {
  passed: 'Checks passed',
  failed: 'Checks failed',
  running: 'Checks running',
};

const placeOf = ({ repository, number, author, createdAt }: ListedPullRequest): string =>
  [
    `${repository}#${number}`,
    author,
    `Opened ${timeAgo(new Date(createdAt), new Date())}`,
  ].join(' \u2022 ');

function statusView({ item, isStarted }: Row): HTMLElement {
  const [kind, label] = item.verdict
    ? [item.verdict, VERDICTS[item.verdict].short]
    : isStarted
      ? ['started', 'Started']
      : ['waiting', 'Not started'];
  return element('span', { className: `status ${kind}` }, label);
}

const checksView = ({ checks }: ListedPullRequest): HTMLElement =>
  element('span', { className: `checks ${checks ?? ''}` }, checks ? CHECKS[checks] : '');

const sizeView = ({ additions, deletions }: ListedPullRequest): HTMLElement =>
  element(
    'span',
    { className: 'size' },
    element('span', { className: 'plus' }, `+${formatNumber(additions)}`),
    ' ',
    element('span', { className: 'minus' }, `\u2212${formatNumber(deletions)}`),
  );

const commentsView = ({ comments }: ListedPullRequest): HTMLElement =>
  element(
    'span',
    { className: 'comments', title: countOf(comments, 'comment') },
    icon('comment'),
    String(comments),
  );

const linkView = ({ url, number }: ListedPullRequest): HTMLElement =>
  element(
    'a',
    {
      className: 'to-github',
      href: url,
      target: '_blank',
      rel: 'noopener noreferrer',
      ariaLabel: `Open #${number} on GitHub`,
    },
    icon('out'),
    element('span', { className: 'tip', ariaHidden: 'true' }, 'Open on GitHub'),
  );

const inboxLink = (): HTMLElement =>
  element(
    'a',
    {
      className: 'inbox',
      href: INBOX,
      target: '_blank',
      rel: 'noopener noreferrer',
    },
    icon('inbox'),
    'Inbox',
  );

const rowView = (row: Row): HTMLElement =>
  element(
    'li',
    {},
    element(
      'button',
      { type: 'button', className: 'pull-request', onclick: row.open },
      element(
        'span',
        { className: `kind${row.item.isDraft ? ' draft' : ''}` },
        icon('pull-request'),
      ),
      element(
        'span',
        { className: 'about-it' },
        element('strong', {}, row.item.title),
        element('small', {}, `${placeOf(row.item)}${row.item.isDraft ? ' \u2022 Draft' : ''}`),
        element(
          'span',
          { className: 'facts' },
          statusView(row),
          checksView(row.item),
          sizeView(row.item),
          commentsView(row.item),
        ),
      ),
    ),
    linkView(row.item),
  );

const sectionView = (title: string, rows: readonly Row[], empty: string): HTMLElement =>
  element(
    'section',
    {},
    element(
      'h2',
      {},
      title,
      element('span', { className: 'count' }, String(rows.length)),
    ),
    rows.length > 0
      ? element('ol', { className: 'pull-requests' }, ...rows.map(rowView))
      : element('p', { className: 'empty' }, empty),
  );

export function listScreen(
  { login, name }: Account,
  queue: ReviewQueue,
  isOpened: (index: number) => boolean,
  open: (index: number) => void,
): HTMLElement {
  const rows = queue.map(
    (item, index): Row => ({
      item,
      isStarted: isOpened(index),
      open: () => open(index),
    }),
  );
  const reviewed = rows.filter(({ item }) => item.verdict);
  const root = newRoot('list');
  root.append(
    element(
      'header',
      { className: 'top' },
      element(
        'div',
        { className: 'hello' },
        element('h1', {}, `Hello, ${name}`),
        element('p', {}, 'You review as ', element('strong', {}, login)),
      ),
      inboxLink(),
      themeButton(),
    ),
    element(
      'div',
      { className: 'stage' },
      element(
        'div',
        {},
        sectionView(
          'Needs your review',
          rows.filter(({ item }) => !item.verdict),
          'All done. Nothing waits for you.',
        ),
        ...(reviewed.length > 0 ? [sectionView('Reviewed now', reviewed, '')] : []),
      ),
    ),
  );
  return root;
}
