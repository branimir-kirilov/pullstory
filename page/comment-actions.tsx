import { children, type JSX } from 'solid-js';
import type { Tour } from './tour.ts';

interface CommentActionsProps {
  tour: Tour;
  part: number;
  children?: JSX.Element;
}

export function CommentActions(props: CommentActionsProps) {
  let box!: HTMLTextAreaElement;
  const others = children(() => props.children);
  const isWriting = (): boolean =>
    props.tour.state.parts[props.part]?.isWriting ?? false;

  const toggle = (): void => {
    if (isWriting()) {
      return props.tour.changePart(props.part, { isWriting: false, comment: '' });
    }
    props.tour.changePart(props.part, { isWriting: true });
    box.focus();
  };
  return (
    <>
      <div class={`actions${others() ? '' : ' single'}`}>
        {others()}
        <button
          type="button"
          class="button"
          aria-pressed={isWriting()}
          onClick={toggle}
        >
          Add a comment
        </button>
      </div>
      <textarea
        ref={box}
        hidden={!isWriting()}
        value={props.tour.state.parts[props.part]?.comment ?? ''}
        placeholder="What do you want to say about this chapter?"
        aria-label="Your comment"
        onInput={(event) =>
          props.tour.changePart(props.part, { comment: event.currentTarget.value })
        }
      />
    </>
  );
}
