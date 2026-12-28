import { codeView } from './code-view.ts';
import { commentBox } from './comment-box.ts';
import { element } from './dom.ts';
import { afterReading } from './reading.ts';
import type { PartView } from './views.ts';

export function partView(view: PartView): Node[] {
  const { payload, index, part, actions } = view;
  const { add, box } = commentBox(view);
  return [
    element('h2', {}, part.title),
    element(
      'dl',
      {},
      ...(part.before
        ? [element('dt', {}, 'Before'), element('dd', {}, part.before)]
        : []),
      element('dt', {}, 'Now'),
      element('dd', {}, part.now),
    ),
    codeView(part.keyCode, { shortName: true }),
    element(
      'button',
      { type: 'button', className: 'link', onclick: () => actions.openCode(index) },
      `See all the ${payload.scope === 'docs' ? 'text' : 'code'} for this part`,
    ),
    element(
      'div',
      { className: 'actions' },
      afterReading(
        element(
          'button',
          {
            type: 'button',
            className: 'button primary',
            title: 'Space or Enter',
            onclick: () => actions.markGood(index),
          },
          'Looks good',
        ),
      ),
      add,
    ),
    box,
  ];
}
