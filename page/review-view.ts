import type { Verdict } from '../src/review.ts';
import type { TourPayload } from '../src/tour-payload.ts';
import { element } from './dom.ts';
import { countOf } from './format.ts';
import { reviewRequest } from './review-request.ts';
import { commentedParts, placeOf } from './part-comments.ts';
import type { ReviewState } from './tour-state.ts';
import { unseenFiles, VERDICTS, whyOnlyComment } from './verdicts.ts';
import type { ListLinks, TourView } from './views.ts';

const CHOICES: readonly Verdict[] = ['approve', 'request-changes', 'comment'];

function commentView(
  { payload, state, actions }: TourView,
  index: number,
): HTMLElement {
  const part = payload.parts[index];
  const box = element('textarea', {
    value: state.parts[index]?.comment ?? '',
    ariaLabel: `Comment on ${part?.title ?? 'this part'}`,
    oninput: () => actions.writeComment(index, box.value),
  });
  const remove = element(
    'button',
    {
      type: 'button',
      className: 'link',
      onclick: () =>
        actions.change(index, { comment: '', isWriting: false, isRead: true }),
    },
    'Remove',
  );
  return element(
    'section',
    { className: 'part-comment' },
    element('strong', {}, `Comment: ${part?.title ?? ''}`),
    element('p', { className: 'small' }, part ? placeOf(part.keyCode) : ''),
    box,
    remove,
  );
}

function messageView({ payload, state, actions }: TourView): HTMLElement {
  const box = element('textarea', {
    className: 'message',
    value: state.review.message,
    placeholder: `Write something to ${payload.pullRequest.author.name}`,
    ariaLabel: 'Your message',
    oninput: () => actions.writeMessage(box.value),
  });
  return box;
}

function verdictButtons({ payload, actions }: TourView): HTMLElement {
  const reason = whyOnlyComment(payload);
  const buttons = CHOICES.map((verdict) =>
    element(
      'button',
      {
        type: 'button',
        className: `button ${verdict}`,
        disabled: reason !== null && verdict !== 'comment',
        onclick: () => actions.askToConfirm(verdict),
      },
      VERDICTS[verdict].label,
    ),
  );
  return element(
    'div',
    {},
    ...(reason ? [element('p', { className: 'small' }, reason)] : []),
    element('div', { className: 'actions verdicts' }, ...buttons),
  );
}

function effectOf({ payload, state }: TourView, verdict: Verdict): string {
  const { message, comments } = reviewRequest(state, verdict);
  const { pullRequest, reviewer } = payload;
  const repository = new URL(pullRequest.url).pathname.split('/').slice(1, 3).join('/');
  const sent = [
    ...(message ? ['your message'] : []),
    ...(comments.length ? [countOf(comments.length, 'comment')] : []),
  ].join(' and ');
  const unseen = verdict === 'approve' ? unseenFiles(payload) : 0;
  return [
    `This goes to ${repository} as ${reviewer}${sent ? `, with ${sent}` : ''}.`,
    ...(verdict === 'request-changes' ? ['It can block the merge.'] : []),
    ...(unseen
      ? [
          `The tour did not show ${unseen} of its ${countOf(pullRequest.changedFiles, 'file')}, such as tests and docs.`,
        ]
      : []),
  ].join(' ');
}

function confirmView(view: TourView, verdict: Verdict): HTMLElement {
  const { payload, state, actions } = view;
  const { isPosting } = state.review;
  const { question, confirm, busy } = VERDICTS[verdict];
  const cancel = element(
    'button',
    {
      type: 'button',
      className: 'button cancel',
      disabled: isPosting,
      onclick: actions.cancelReview,
    },
    'Cancel',
  );
  const send = element(
    'button',
    {
      type: 'button',
      className: `button ${verdict}`,
      disabled: isPosting,
      onclick: ({ detail }) => {
        if (detail < 2) actions.sendReview();
      },
    },
    isPosting ? busy : confirm,
  );
  return element(
    'section',
    { className: 'confirm', role: 'group', ariaLabel: 'Confirm' },
    element('strong', {}, `${question} PR ${payload.pullRequest.number}?`),
    element('p', { className: 'small' }, effectOf(view, verdict)),
    element('div', { className: 'actions' }, cancel, send),
  );
}

const goOnButton = (list: ListLinks): HTMLElement =>
  element(
    'div',
    { className: 'actions single' },
    element(
      'button',
      {
        type: 'button',
        className: 'button primary',
        onclick: () => (list.hasNext() ? list.goToNext() : list.goToList()),
      },
      list.hasNext() ? 'Review the next PR' : 'Back to the list',
    ),
  );

export const postedView = (
  { verdict, url }: NonNullable<ReviewState['posted']>,
  list: ListLinks | null,
): Node[] => [
  element('h2', { role: 'status' }, VERDICTS[verdict].done),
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
  ...(list ? [goOnButton(list)] : []),
];

export function reviewView(view: TourView): Node[] {
  const { state } = view;
  const { confirming, problem } = state.review;
  const asked = commentedParts(state);
  return [
    element(
      'fieldset',
      { disabled: confirming !== null },
      ...asked.map((index) => commentView(view, index)),
      messageView(view),
    ),
    ...(problem
      ? [element('p', { className: 'failure', role: 'alert' }, problem)]
      : []),
    confirming ? confirmView(view, confirming) : verdictButtons(view),
  ];
}
