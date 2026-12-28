import { For, Show } from 'solid-js';
import type { Verdict } from '../../src/github/review.ts';
import { ConfirmView } from './confirm-view.tsx';
import { placeOf } from './part-comments.ts';
import type { Tour } from '../tour/tour.ts';
import { VERDICTS, whyOnlyComment } from './verdicts.ts';

const CHOICES: readonly Verdict[] = ['approve', 'request-changes', 'comment'];

function PartComment(props: { tour: Tour; index: number }) {
  const part = props.tour.payload.parts[props.index];
  const write = (comment: string): void =>
    props.tour.changePart(props.index, {
      comment,
      isRead: true,
      isWriting: !comment.trim(),
    });
  return (
    <section class="part-comment">
      <strong>{`Comment: ${part?.title ?? ''}`}</strong>
      <p class="small">{part ? placeOf(part.keyCode) : ''}</p>
      <textarea
        value={props.tour.state.parts[props.index]?.comment ?? ''}
        aria-label={`Comment on ${part?.title ?? 'this chapter'}`}
        onInput={(event) => write(event.currentTarget.value)}
      />
      <button
        type="button"
        class="link"
        onClick={() =>
          props.tour.changePart(props.index, {
            comment: '',
            isWriting: false,
            isRead: true,
          })
        }
      >
        Remove
      </button>
    </section>
  );
}

function VerdictButtons(props: { tour: Tour; choose: (verdict: Verdict) => void }) {
  const reason = whyOnlyComment(props.tour.payload);
  return (
    <div>
      <Show when={reason}>
        <p class="small">{reason}</p>
      </Show>
      <div class="actions verdicts">
        <For each={CHOICES}>
          {(verdict) => (
            <button
              type="button"
              class={`button ${verdict}`}
              disabled={reason !== null && verdict !== 'comment'}
              data-hotkey={VERDICTS[verdict].hotkey}
              onClick={() => props.choose(verdict)}
            >
              <kbd aria-hidden="true">{VERDICTS[verdict].hotkey.toUpperCase()}</kbd>
              {VERDICTS[verdict].label}
            </button>
          )}
        </For>
      </div>
    </div>
  );
}

export function ReviewView(props: { tour: Tour; commented: readonly number[] }) {
  let message!: HTMLTextAreaElement;
  const review = () => props.tour.state.review;

  const choose = (verdict: Verdict): void => {
    props.tour.askToConfirm(verdict);
    if (review().problem) message.focus();
  };
  return (
    <>
      <fieldset disabled={review().confirming !== null}>
        <For each={props.commented}>
          {(index) => <PartComment tour={props.tour} index={index} />}
        </For>
        <textarea
          ref={message}
          class="message"
          value={review().message}
          placeholder={`Write something to ${props.tour.payload.pullRequest.author.name}`}
          aria-label="Your message"
          onInput={(event) =>
            props.tour.changeReview({ message: event.currentTarget.value })
          }
        />
      </fieldset>
      <Show when={review().problem}>
        <p class="failure" role="alert">
          {review().problem}
        </p>
      </Show>
      <Show
        when={review().confirming}
        keyed
        fallback={<VerdictButtons tour={props.tour} choose={choose} />}
      >
        {(verdict) => <ConfirmView tour={props.tour} verdict={verdict} />}
      </Show>
    </>
  );
}
