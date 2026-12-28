import type { ReviewRequest, Verdict } from '../src/review.ts';
import type { TourPayload } from '../src/tour-payload.ts';
import { element } from './dom.ts';
import { countOf } from './format.ts';
import { postReview, reviewRequest } from './post-review.ts';
import { askedParts, placeOf, reviewText } from './review-text.ts';
import type { TourState } from './tour-state.ts';
import {
  unseenFiles,
  VERDICTS,
  whatIsMissing,
  whyOnlyComment,
} from './verdicts.ts';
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
    element('strong', {}, 'Message'),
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

function verdictView(
  { payload, readState, actions }: ReviewView,
  onChange: () => void,
): HTMLElement {
  const reason = whyOnlyComment(payload);
  const choices = Object.entries(VERDICTS).map(([value, { label }]) => {
    const verdict = value as Verdict;
    const input = element('input', {
      type: 'radio',
      name: 'verdict',
      value,
      checked: readState().verdict === verdict,
      disabled: reason !== null && verdict !== 'comment',
      onchange: () => {
        actions.chooseVerdict(verdict);
        onChange();
      },
    });
    return element('label', {}, input, label);
  });
  return element(
    'fieldset',
    { className: 'question' },
    element('legend', {}, 'Your verdict'),
    element('div', { className: 'verdicts' }, ...choices),
    ...(reason ? [element('p', { className: 'small' }, reason)] : []),
  );
}

function contentOf({ message, questions }: ReviewRequest): string {
  const content = [
    ...(message ? ['your message'] : []),
    ...(questions.length ? [countOf(questions.length, 'question')] : []),
  ];
  return content.join(' and ');
}

function summaryOf({ payload, readState }: ReviewView): string {
  const review = reviewRequest(readState());
  const missing = whatIsMissing(review);
  if (missing) return missing;
  const { pullRequest, reviewer } = payload;
  const repository = new URL(pullRequest.url).pathname.split('/').slice(1, 3).join('/');
  const where = `PR ${pullRequest.number} in ${repository}, as ${reviewer}`;
  const content = contentOf(review);
  if (review.verdict === 'comment') {
    return `This posts ${content} to ${where}. It does not approve the pull request.`;
  }
  if (review.verdict === 'request-changes') {
    return `This requests changes on ${where}, with ${content}. It can block the merge.`;
  }
  const unseen = unseenFiles(payload);
  const left = unseen
    ? ` The tour did not show ${unseen} of its ${countOf(pullRequest.changedFiles, 'file')}, such as tests and docs.`
    : '';
  return `This approves ${where}${content ? `, with ${content}` : ''}.${left}`;
}

export function reviewView(view: ReviewView): Node[] {
  const summary = element('p', { className: 'small' });
  const problem = element('p', { className: 'failure', role: 'alert', hidden: true });
  const post = element('button', { type: 'button', className: 'button primary' });
  const fields = element('fieldset');

  const update = (): void => {
    const review = reviewRequest(view.readState());
    summary.textContent = summaryOf(view);
    post.disabled = whatIsMissing(review) !== null;
    post.textContent = VERDICTS[review.verdict].button;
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
    verdictView(view, update),
    summary,
    problem,
    element('div', { className: 'actions' }, post, copyButton(view)),
  );
  update();
  return [fields];
}

const POSTED: Record<Verdict, string> = {
  comment: 'Your review is on the pull request.',
  approve: 'You approved the pull request.',
  'request-changes': 'You requested changes on the pull request.',
};

export const postedView = (verdict: Verdict, url: string): Node[] => [
  element('p', {}, POSTED[verdict]),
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
