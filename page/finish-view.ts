import type { TourPayload } from '../src/tour-payload.ts';
import { element } from './dom.ts';
import { countOf } from './format.ts';
import { commentedParts, opinionOf } from './part-comments.ts';
import { postedView, reviewView } from './review-view.ts';
import { isDone } from './tour-state.ts';
import type { TourView } from './views.ts';

const uncoveredView = ({ uncovered, codeFiles, scope }: TourPayload): Node =>
  uncovered.length === 0
    ? element('p', {}, scope === 'code' ? 'The tour covered every code file.' : 'The tour covered every file.')
    : element(
        'details',
        {},
        element(
          'summary',
          {},
          `The tour didn\u2019t cover ${uncovered.length} of ${countOf(codeFiles, scope === 'code' ? 'code file' : 'file')}`,
        ),
        element(
          'ul',
          {},
          ...uncovered.map(({ path, added }) => element('li', {}, `${path} (+${added})`)),
        ),
      );

const openView = (count: number, { actions }: TourView): Node[] => [
  element('h2', {}, `${countOf(count, 'part')} still open`),
  element('p', {}, 'You can send your review after the last one.'),
  element(
    'div',
    { className: 'actions single' },
    element(
      'button',
      {
        type: 'button',
        className: 'button primary',
        onclick: actions.goToOpenStep,
      },
      'Go to the next one',
    ),
  ),
];

export function finishView(view: TourView): Node[] {
  const { payload, state } = view;
  const open = payload.parts.filter((part, index) => !isDone(part, state.parts[index]));
  if (open.length > 0) return openView(open.length, view);
  const { posted } = state.review;
  if (posted && commentedParts(state).length === 0) return postedView(posted, view.list);
  return [
    element('h2', {}, 'What do you think of this PR?'),
    ...(payload.parts.length > 0
      ? [element('p', {}, `${opinionOf(state)}.`)]
      : []),
    ...(payload.tryByHand
      ? [element('p', {}, element('strong', {}, 'Try by hand: '), payload.tryByHand)]
      : []),
    uncoveredView(payload),
    ...reviewView(view),
  ];
}
