import { element } from './dom.ts';
import type { PartView } from './views.ts';

export function commentBox({ index, partState, actions }: PartView): {
  add: HTMLElement;
  box: HTMLElement;
} {
  const box = element('textarea', {
    hidden: !partState.isWriting,
    value: partState.comment,
    placeholder: 'What do you want to say about this part?',
    ariaLabel: 'Your comment',
    oninput: () => actions.writeComment(index, box.value),
  });
  const add = element(
    'button',
    {
      type: 'button',
      className: 'button',
      ariaPressed: String(partState.isWriting),
      onclick: () => {
        const isWriting = box.hidden;
        actions.change(index, {
          isWriting,
          ...(!isWriting && { comment: '' }),
        });
      },
    },
    'Add a comment',
  );
  return { add, box };
}
