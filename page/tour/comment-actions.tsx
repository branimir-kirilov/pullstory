import { createSignal, Match, onMount, Show, Switch, type JSX } from 'solid-js';
import { DiscardDialog } from './discard-dialog.tsx';
import { hasComment, type PartState } from './tour-state.ts';
import type { Tour } from './tour.ts';

interface CommentProps {
  tour: Tour;
  part: number;
}

const partOf = ({ tour, part }: CommentProps): PartState | undefined =>
  tour.state.parts[part];

const remove = ({ tour, part }: CommentProps): void =>
  tour.changePart(part, { isWriting: false, comment: '' });

const edit = ({ tour, part }: CommentProps): void =>
  tour.changePart(part, { isWriting: true });

export function CommentEditor(props: CommentProps) {
  let box!: HTMLTextAreaElement;
  const textBefore = partOf(props)?.comment ?? '';
  const [isAsking, setIsAsking] = createSignal(false);
  const canSave = (): boolean => hasComment(partOf(props));

  const save = (): void => {
    if (canSave()) props.tour.goOn();
  };
  const discard = (): void =>
    props.tour.changePart(props.part, { isWriting: false, comment: textBefore });

  const cancel = (): void => {
    const text = partOf(props)?.comment ?? '';
    if (text.trim() === textBefore.trim()) return discard();
    setIsAsking(true);
  };
  const keepWriting = (): void => {
    setIsAsking(false);
    box.focus();
  };
  const useKey = (event: KeyboardEvent): void => {
    if (event.key === 'Escape') {
      event.preventDefault();
      return cancel();
    }
    if (event.key !== 'Enter' || event.shiftKey || event.isComposing) return;
    event.preventDefault();
    if (!event.repeat) save();
  };
  onMount(() => {
    box.focus();
    box.setSelectionRange(box.value.length, box.value.length);
    box.parentElement?.scrollIntoView({ block: 'nearest' });
  });
  return (
    <div class="comment-editor">
      <textarea
        ref={box}
        value={partOf(props)?.comment ?? ''}
        placeholder="What do you want to say about this chapter?"
        aria-label="Your comment"
        onKeyDown={useKey}
        onInput={(event) =>
          props.tour.changePart(props.part, { comment: event.currentTarget.value })
        }
      />
      <div class="actions">
        <button type="button" class="button" onClick={cancel}>
          <kbd aria-hidden="true">Esc</kbd>
          Cancel
        </button>
        <button
          type="button"
          class="button primary"
          disabled={!canSave()}
          onClick={save}
        >
          <kbd aria-hidden="true">Enter</kbd>
          <span>
            Save and continue
            <small>Sent with your review at the end</small>
          </span>
        </button>
      </div>
      <Show when={isAsking()}>
        <DiscardDialog
          question={textBefore ? 'Discard your changes?' : 'Discard your comment?'}
          keep={keepWriting}
          discard={discard}
        />
      </Show>
    </div>
  );
}

export const ContinueButton = (props: { tour: Tour }) => (
  <button
    type="button"
    class="button primary"
    title="Space or Enter"
    onClick={() => props.tour.goOn()}
  >
    <kbd aria-hidden="true">Space</kbd>
    Continue
  </button>
);

const SavedComment = (props: CommentProps) => (
  <>
    <p class="note">
      <strong>Your comment</strong>
      {partOf(props)?.comment.trim()}
    </p>
    <div class="note-actions">
      <button type="button" class="link" onClick={() => edit(props)}>
        Edit
      </button>
      <button type="button" class="link" onClick={() => remove(props)}>
        Remove
      </button>
    </div>
    <div class="actions single">
      <ContinueButton tour={props.tour} />
    </div>
  </>
);

export const CommentActions = (props: CommentProps & { children: JSX.Element }) => (
  <Switch fallback={props.children}>
    <Match when={partOf(props)?.isWriting}>
      <CommentEditor tour={props.tour} part={props.part} />
    </Match>
    <Match when={hasComment(partOf(props))}>
      <SavedComment tour={props.tour} part={props.part} />
    </Match>
  </Switch>
);

export const AddComment = (props: CommentProps) => (
  <button type="button" class="button" onClick={() => edit(props)}>
    <kbd aria-hidden="true">C</kbd>
    {hasComment(partOf(props)) ? 'Edit your comment' : 'Add a comment'}
  </button>
);
