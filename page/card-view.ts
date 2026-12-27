import type {
  Card,
  ShowCard,
  StoryPayload,
  SummaryCard,
} from '../src/types.ts';
import { element } from './dom.ts';
import { formatNumber, readableTitle } from './format.ts';

function sizeView({ pullRequest, codeLines }: StoryPayload): HTMLElement {
  const { additions, deletions, changedFiles } = pullRequest;
  return element(
    'div',
    { className: 'size' },
    element('strong', {}, `+${formatNumber(additions)}`),
    element('span', {}, `\u2212${formatNumber(deletions)}`),
    element('meter', { max: Math.max(additions, 1), value: codeLines, ariaLabel: 'Share of added lines that is code' }),
    element(
      'p',
      {},
      `${formatNumber(changedFiles)} files. ${formatNumber(codeLines)} of the added lines are code, the rest is tests, docs and generated files.`,
    ),
  );
}

const summaryView = (card: SummaryCard, payload: StoryPayload): Node[] => [
  element('h1', {}, readableTitle(payload.pullRequest.title)),
  element('p', {}, card.text),
  sizeView(payload),
];

const showView = ({ text, change, note }: ShowCard): Node[] => [
  element('h2', {}, text),
  ...(change
    ? [
        element(
          'p',
          { className: 'change' },
          element('del', {}, change.before),
          ' ',
          element('ins', {}, change.after),
        ),
      ]
    : []),
  ...(note ? [element('p', {}, note)] : []),
];

function contentOf(card: Card, payload: StoryPayload): Node[] {
  switch (card.type) {
    case 'summary':
      return summaryView(card, payload);
    case 'show':
      return showView(card);
    default:
      return [element('h2', {}, card.text)];
  }
}

export const cardView = (card: Card, payload: StoryPayload): HTMLElement =>
  element('article', {}, ...contentOf(card, payload));
