import { onMount, type JSX } from 'solid-js';

interface DialogProps {
  title: string;
  onClose: () => void;
  children: JSX.Element;
}

export function Dialog(props: DialogProps) {
  let dialog!: HTMLDialogElement;
  onMount(() => dialog.showModal());
  return (
    <dialog ref={dialog} onClose={() => props.onClose()}>
      <header>
        <h2>{props.title}</h2>
        <button type="button" class="link" onClick={() => dialog.close()}>
          Close
        </button>
      </header>
      <div class="body">{props.children}</div>
    </dialog>
  );
}
