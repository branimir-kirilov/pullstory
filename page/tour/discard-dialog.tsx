import { onMount } from 'solid-js';

interface DiscardDialogProps {
  question: string;
  keep: () => void;
  discard: () => void;
}

export function DiscardDialog(props: DiscardDialogProps) {
  let dialog!: HTMLDialogElement;
  onMount(() => dialog.showModal());
  return (
    <dialog
      ref={dialog}
      class="ask"
      aria-label={props.question}
      onClose={() => props.keep()}
    >
      <h2>{props.question}</h2>
      <p>You lose the text that you wrote.</p>
      <div class="actions">
        <button type="button" class="button" onClick={() => dialog.close()}>
          Keep writing
        </button>
        <button
          type="button"
          class="button request-changes"
          onClick={() => props.discard()}
        >
          Discard
        </button>
      </div>
    </dialog>
  );
}
