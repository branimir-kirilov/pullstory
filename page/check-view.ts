import type { CheckOnPage, FindLineOnPage } from '../src/tour-payload.ts';
import type { QuizCheck } from '../src/tour.ts';
import { codeView } from './code-view.ts';
import { commentBox } from './comment-box.ts';
import { element } from './dom.ts';
import { afterReading } from './reading.ts';
import type { PartView } from './views.ts';

type Choose = (pick: number) => void;

function optionsView(
  { options, answer }: QuizCheck,
  pick: number | null,
  choose: Choose,
): HTMLElement {
  const buttons = options.map((option, index) => {
    const button = element(
      'button',
      {
        type: 'button',
        className: 'button option',
        disabled: pick !== null,
        onclick: () => choose(index),
      },
      option,
    );
    if (pick !== null && index === answer) button.dataset.result = 'right';
    else if (index === pick) button.dataset.result = 'wrong';
    return afterReading(button);
  });
  return element('div', { className: 'actions single' }, ...buttons);
}

const linesView = (
  { code, answer }: FindLineOnPage,
  pick: number | null,
  choose: Choose,
): Node[] => [
  ...(pick === null
    ? [element('p', { className: 'small' }, 'Tap the line in the code.')]
    : []),
  codeView(code, { shortName: true, choice: { answer, pick, choose } }),
];

const resultView = ({ answer, why }: CheckOnPage, pick: number): HTMLElement =>
  element(
    'p',
    { role: 'status' },
    element('strong', {}, pick === answer ? 'Right. ' : 'Not quite. '),
    why,
  );

function answeredView(view: PartView, check: CheckOnPage, pick: number): Node[] {
  const { add, box } = commentBox(view);
  return [
    resultView(check, pick),
    element('div', { className: 'actions single' }, add),
    box,
  ];
}

export function checkView(view: PartView): Node[] {
  const { index, part, partState, actions } = view;
  const { check, title } = part;
  if (!check) return [];
  const { pick } = partState;
  const choose: Choose = (choice) => actions.change(index, { pick: choice });
  const label = check.kind === 'quiz' ? 'Quick check' : 'Find the line';
  return [
    element('p', { className: 'small label' }, `${label}: ${title}`),
    element('h2', {}, check.question),
    ...(check.kind === 'quiz'
      ? [optionsView(check, pick, choose)]
      : linesView(check, pick, choose)),
    ...(pick === null ? [] : answeredView(view, check, pick)),
  ];
}
