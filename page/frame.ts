import type { TourPayload } from '../src/tour-payload.ts';
import { element } from './dom.ts';
import { createHeader, type HeaderActions } from './header-view.ts';
import { canGoOn, isDone, type Step, type TourState } from './tour-state.ts';

interface FrameActions extends HeaderActions {
  goBack: () => void;
  goOn: () => void;
}

export interface Frame {
  stage: HTMLElement;
  showNavigation: (step: Step, state: TourState) => void;
  show: (step: Step, state: TourState, content: readonly Node[]) => void;
}

export function createFrame(
  root: HTMLElement,
  { pullRequest, parts }: TourPayload,
  actions: FrameActions,
): Frame {
  const header = createHeader(pullRequest, actions);
  const bars = parts.map(() => element('i'));
  const stage = element('div', { className: 'stage' });
  const back = element('button', { type: 'button', onclick: actions.goBack }, 'Back');
  const next = element('button', { type: 'button', onclick: actions.goOn });
  root.replaceChildren(
    element('div', { className: 'bars', ariaHidden: 'true' }, ...bars),
    header.node,
    stage,
    element('nav', {}, back, next),
  );

  const showNavigation = (step: Step, state: TourState): void => {
    back.disabled = step.kind === 'map';
    next.disabled = !canGoOn(step, state);
    next.textContent = step.kind === 'map' ? 'Start' : 'Next';
  };
  return {
    stage,
    showNavigation,
    show: (step, state, content) => {
      const current = 'part' in step ? step.part : null;
      root.dataset.step = step.kind;
      header.show(
        current === null ? '' : `Part ${current + 1} of ${parts.length}`,
        step.kind === 'map',
      );
      bars.forEach((bar, index) => {
        bar.classList.toggle('done', isDone(parts[index], state.parts[index]));
        bar.classList.toggle('current', index === current);
      });
      stage.replaceChildren(element('div', {}, ...content));
      showNavigation(step, state);
    },
  };
}
