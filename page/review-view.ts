import { element } from './dom.ts';
import { askedParts, placeOf, reviewText } from './review-text.ts';
import { NEW_PART, type TourState } from './tour-state.ts';
import type { TourActions } from './views.ts';
import type { TourPayload } from '../src/tour-payload.ts';

interface ReviewView {
  payload: TourPayload;
  readState: () => TourState;
  actions: TourActions;
}

function questionView(
  { payload, readState, actions }: ReviewView,
  index: number,
): HTMLElement {
  const part = payload.parts[index];
  const box = element('textarea', {
    value: readState().parts[index]?.question ?? NEW_PART.question,
    ariaLabel: `Question about ${part?.title ?? 'this part'}`,
    oninput: () => actions.writeQuestion(index, box.value),
  });
  const remove = element(
    'button',
    {
      type: 'button',
      className: 'link',
      onclick: () => {
        actions.change(index, { question: '', isAsking: false, isRead: true });
        actions.openReview();
      },
    },
    'Remove',
  );
  return element(
    'section',
    { className: 'question' },
    element('strong', {}, part?.title ?? ''),
    element('p', { className: 'small' }, part ? placeOf(part.keyCode) : ''),
    box,
    remove,
  );
}

function copyButton({ payload, readState }: ReviewView): HTMLElement {
  const button = element(
    'button',
    { type: 'button', className: 'button primary' },
    'Copy review',
  );
  button.onclick = () => {
    navigator.clipboard.writeText(reviewText(payload.parts, readState())).then(
      () => void (button.textContent = 'Copied'),
      () => void (button.textContent = 'Could not copy'),
    );
  };
  return button;
}

export function reviewView(view: ReviewView): Node[] {
  const asked = askedParts(view.readState());
  if (asked.length === 0) {
    return [element('p', {}, 'You have no questions, so there is nothing to copy.')];
  }
  return [
    ...asked.map((index) => questionView(view, index)),
    copyButton(view),
    element('p', { className: 'small' }, 'Nothing is posted to GitHub.'),
  ];
}
