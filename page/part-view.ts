import { codeView } from './code-view.ts';
import { element } from './dom.ts';
import { hidesNow } from './tour-state.ts';
import type { PartView } from './views.ts';

function askView({ index, partState, actions }: PartView): {
  ask: HTMLElement;
  box: HTMLElement;
} {
  const box = element('textarea', {
    hidden: !partState.isAsking,
    value: partState.question,
    placeholder: 'What do you want to ask about this part?',
    ariaLabel: 'Your question',
    oninput: () => actions.writeQuestion(index, box.value),
  });
  const ask = element(
    'button',
    {
      type: 'button',
      className: 'button',
      ariaPressed: String(partState.isAsking),
      onclick: () => {
        const isAsking = box.hidden;
        actions.change(index, {
          isAsking,
          ...(!isAsking && { question: '' }),
        });
      },
    },
    'Ask about this',
  );
  return { ask, box };
}

export function partView(view: PartView): Node[] {
  const { payload, index, part, partState, actions } = view;
  const isHidden = Boolean(hidesNow(payload.parts)[index]) && !partState.isRevealed;
  const now = isHidden
    ? element(
        'button',
        {
          type: 'button',
          className: 'button reveal',
          onclick: () => actions.change(index, { isRevealed: true }),
        },
        'What changed? Tap to see',
      )
    : part.now;
  const { ask, box } = askView(view);
  return [
    element('h2', {}, part.title),
    element(
      'dl',
      {},
      ...(part.before
        ? [element('dt', {}, 'Before'), element('dd', {}, part.before)]
        : []),
      element('dt', {}, 'Now'),
      element('dd', {}, now),
    ),
    codeView(part.keyCode, { shortName: true }),
    element(
      'button',
      { type: 'button', className: 'link', onclick: () => actions.openCode(index) },
      'See all the code for this part',
    ),
    element(
      'div',
      { className: 'actions' },
      element(
        'button',
        {
          type: 'button',
          className: 'button primary',
          disabled: isHidden,
          onclick: () => actions.markRead(index),
        },
        'Got it',
      ),
      ask,
    ),
    box,
  ];
}
