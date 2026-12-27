import type { TourPayload } from '../src/tour-payload.ts';
import { element } from './dom.ts';
import { countOf } from './format.ts';
import { askedParts } from './review-text.ts';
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

export function finishView({ payload, state, actions }: TourView): Node[] {
  const open = payload.parts.filter((part, index) => !isDone(part, state.parts[index]));
  const questions = askedParts(state).length;
  const isOpen = open.length > 0;
  return [
    element(
      'h2',
      {},
      isOpen
        ? `${countOf(open.length, 'part')} still open`
        : 'You\u2019ve been through the whole PR',
    ),
    element(
      'p',
      {},
      questions
        ? `You have ${countOf(questions, 'question')} for the author.`
        : 'You have no questions so far.',
    ),
    element('p', {}, element('strong', {}, 'Try by hand: '), payload.tryByHand),
    uncoveredView(payload),
    element(
      'div',
      { className: 'actions single' },
      element(
        'button',
        {
          type: 'button',
          className: 'button primary',
          onclick: isOpen ? actions.goToOpenStep : actions.openReview,
        },
        isOpen ? 'Go to the next one' : 'Check my review',
      ),
    ),
  ];
}
