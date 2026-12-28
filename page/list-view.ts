import type { ListedPullRequest } from '../src/review.ts';
import type { Account, CheckResult } from '../src/types.ts';
import { element } from './dom.ts';
import { countOf, formatNumber, initials, timeAgo } from './format.ts';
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

function avatarView({ name }: Account): HTMLElement {
  const letters = element('span', { className: 'avatar', ariaHidden: 'true' }, initials(name));
  const picture = element('img', { className: 'avatar', alt: '', src: 'avatar' });
  picture.onerror = () => picture.replaceWith(letters);
  return picture;
}

function accountView(account: Account): HTMLElement {
  const { login, name, email } = account;
  const details = [...(name === login ? [] : [name]), ...(email ? [email] : [])];
  return element(
    'div',
    { className: 'account' },
    avatarView(account),
    element(
      'div',
      {},
      element('h1', {}, login),
      ...(details.length ? [element('p', {}, details.join(' \u00b7 '))] : []),
    ),
  );
}

const inboxLink = (): HTMLElement =>
  element(
    'a',
    {
      className: 'icon inbox',
      href: INBOX,
      target: '_blank',
      rel: 'noopener noreferrer',
      ariaLabel: 'GitHub inbox',
    },
    icon('inbox'),
    element('span', { className: 'tip', ariaHidden: 'true' }, 'GitHub inbox'),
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

const sectionView = (title: string, rows: readonly Row[]): HTMLElement =>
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
      : emptyView(),
  );

export interface ListScreen {
  root: HTMLElement;
  stage: HTMLElement;
  showCheck: (at: number, problem: string | null) => void;
}

const emptyView = (): HTMLElement =>
  element(
    'div',
    { className: 'empty' },
    icon('inbox'),
    element('strong', {}, 'Nothing waits for your review'),
    element('p', {}, 'Leave this page open. New pull requests show up here by themselves.'),
  );

export function listScreen(
  account: Account,
  queue: ReviewQueue,
  isOpened: (id: number) => boolean,
  open: (id: number) => void,
): ListScreen {
  const rows = queue.map(
    (item): Row => ({
      item,
      isStarted: isOpened(item.id),
      open: () => open(item.id),
    }),
  );
  const reviewed = rows.filter(({ item }) => item.verdict);
  const root = newRoot('list');
  const check = element('p', { className: 'last-check' });
  const stage = element(
    'div',
    { className: 'stage' },
    element(
      'div',
      {},
      sectionView(
        'Needs your review',
        rows.filter(({ item }) => !item.verdict),
      ),
      ...(reviewed.length > 0 ? [sectionView('Reviewed now', reviewed)] : []),
    ),
  );
  root.append(
    element(
      'header',
      { className: 'top' },
      accountView(account),
      inboxLink(),
      themeButton(),
    ),
    stage,
    check,
  );
  return {
    root,
    stage,
    showCheck: (at, problem) => {
      const time = new Date(at).toLocaleTimeString([], { timeStyle: 'short' });
      check.textContent = problem
        ? `Could not check GitHub. ${problem}`
        : `Last checked at ${time}`;
    },
  };
}
