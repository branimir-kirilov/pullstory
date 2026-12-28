import type { TourPayload } from '../src/tour-payload.ts';
import { element } from './dom.ts';
import { countOf } from './format.ts';
import { askedParts } from './questions.ts';
import { postedView, reviewView } from './review-view.ts';
import { isDone } from './tour-state.ts';
import type { TourView } from './views.ts';

const uncoveredView = ({ uncovered, codeFiles }: TourPayload): Node =>
  uncovered.length === 0
    ? element('p', {}, 'The tour covered every code file.')
    : element(
        'details',
        {},
        element(
          'summary',
          {},
          `The tour didn\u2019t cover ${uncovered.length} of ${countOf(codeFiles, 'code file')}`,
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
  if (posted && askedParts(state).length === 0) return postedView(posted);
  return [
    element('h2', {}, 'What do you think of this PR?'),
    element('p', {}, element('strong', {}, 'Try by hand: '), payload.tryByHand),
    uncoveredView(payload),
    ...reviewView(view),
  ];
}
