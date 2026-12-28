import type { TourPayload } from '../src/tour-payload.ts';
import { element } from './dom.ts';
import { countOf } from './format.ts';
import { postReview, reviewRequest } from './post-review.ts';
import { askedParts, placeOf, reviewText } from './review-text.ts';
import type { TourState } from './tour-state.ts';
import type { TourActions } from './views.ts';

interface ReviewView {
  payload: TourPayload;
  readState: () => TourState;
  actions: TourActions;
  showPosted: (url: string) => void;
}

function questionView(
  { payload, readState, actions }: ReviewView,
  index: number,
  onChange: () => void,
): HTMLElement {
  const part = payload.parts[index];
  const box = element('textarea', {
    value: readState().parts[index]?.question ?? '',
    ariaLabel: `Question about ${part?.title ?? 'this part'}`,
    oninput: () => {
      actions.writeQuestion(index, box.value);
      onChange();
    },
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

function messageView(
  { readState, actions }: ReviewView,
  onChange: () => void,
): HTMLElement {
  const box = element('textarea', {
    value: readState().message,
    placeholder: 'Anything about the whole pull request',
    oninput: () => {
      actions.writeMessage(box.value);
      onChange();
    },
  });
  return element(
    'label',
    { className: 'question message' },
    element('strong', {}, 'Message (optional)'),
    box,
  );
}

function copyButton({ payload, readState }: ReviewView): HTMLButtonElement {
  const button = element('button', { type: 'button', className: 'button' }, 'Copy');
  button.onclick = () => {
    navigator.clipboard.writeText(reviewText(payload.parts, readState())).then(
      () => void (button.textContent = 'Copied'),
      () => void (button.textContent = 'Could not copy'),
    );
  };
  return button;
}

function summaryOf({ payload, readState }: ReviewView): string {
  const { pullRequest, reviewer } = payload;
  const { message, questions } = reviewRequest(readState());
  if (!message && questions.length === 0) {
    return 'Write a message, or ask about a part, to post something.';
  }
  const content = [
    ...(message ? ['your message'] : []),
    ...(questions.length ? [countOf(questions.length, 'question')] : []),
  ].join(' and ');
  const repository = new URL(pullRequest.url).pathname.split('/').slice(1, 3).join('/');
  return `This posts ${content} to PR ${pullRequest.number} in ${repository}, as ${reviewer}. It does not approve the pull request.`;
}

export function reviewView(view: ReviewView): Node[] {
  const summary = element('p', { className: 'small' });
  const problem = element('p', { className: 'failure', role: 'alert', hidden: true });
  const post = element('button', { type: 'button', className: 'button primary' });
  const fields = element('fieldset');

  const update = (): void => {
    const { message, questions } = reviewRequest(view.readState());
    summary.textContent = summaryOf(view);
    post.disabled = !message && questions.length === 0;
    post.textContent = 'Post to GitHub';
  };
  post.onclick = () => {
    fields.disabled = true;
    problem.hidden = true;
    post.textContent = 'Posting...';
    postReview(reviewRequest(view.readState())).then(
      ({ url }) => view.showPosted(url),
      (error: unknown) => {
        const reason = error instanceof Error ? error.message : String(error);
        fields.disabled = false;
        problem.hidden = false;
        problem.textContent = `Not posted. ${reason}`;
        update();
      },
    );
  };

  fields.append(
    ...askedParts(view.readState()).map((index) => questionView(view, index, update)),
    messageView(view, update),
    summary,
    problem,
    element('div', { className: 'actions' }, post, copyButton(view)),
  );
  update();
  return [fields];
}

export const postedView = (url: string): Node[] => [
  element('p', {}, 'Your review is on the pull request.'),
  element(
    'a',
    {
      className: 'link',
      href: url,
      target: '_blank',
      rel: 'noopener noreferrer',
    },
    'See it on GitHub',
  ),
];
