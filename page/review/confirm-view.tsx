import { onMount } from 'solid-js';
import type { Verdict } from '../../src/github/review.ts';
import { countOf } from '../shared/format.ts';
import { reviewRequest } from './review-request.ts';
import type { Tour } from '../tour/tour.ts';
import { unseenFiles, VERDICTS } from './verdicts.ts';

function effectOf({ payload, state }: Tour, verdict: Verdict): string {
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
          `The tour did not fully show ${unseen} of its ${countOf(pullRequest.changedFiles, 'file')}. They are listed above.`,
        ]
      : []),
  ].join(' ');
}

export function ConfirmView(props: { tour: Tour; verdict: Verdict }) {
  let box!: HTMLElement;
  let cancel!: HTMLButtonElement;
  const { verdict } = props;
  const { question, confirm, busy } = VERDICTS[verdict];
  const isPosting = (): boolean => props.tour.state.review.isPosting;

  onMount(() => {
    box.scrollIntoView({ block: 'nearest' });
    cancel.focus();
  });
  return (
    <section ref={box} class="confirm" role="group" aria-label="Confirm">
      <strong>{`${question} PR ${props.tour.payload.pullRequest.number}?`}</strong>
      <p class="small">{effectOf(props.tour, verdict)}</p>
      <div class="actions">
        <button
          ref={cancel}
          type="button"
          class="button"
          disabled={isPosting()}
          data-hotkey="n"
          onClick={() => props.tour.changeReview({ confirming: null })}
        >
          <kbd aria-hidden="true">N</kbd>
          Cancel
        </button>
        <button
          type="button"
          class={`button ${verdict}`}
          disabled={isPosting()}
          data-hotkey="y"
          onClick={({ detail }) => {
            if (detail < 2) void props.tour.sendReview();
          }}
        >
          <kbd aria-hidden="true">Y</kbd>
          {isPosting() ? busy : confirm}
        </button>
      </div>
    </section>
  );
}
