import { onCleanup, onMount } from 'solid-js';
import { canComment, canGoOn } from './tour-state.ts';
import { isForPage, letterOf } from '../shared/hotkeys.ts';
import type { Tour } from './tour.ts';

export function spaceAction({ step, state }: Tour): 'Continue' | 'Looks good' | null {
  if (step.kind === 'map' || step.kind === 'finish') return null;
  if (canGoOn(step, state)) return 'Continue';
  const isPlain = step.kind === 'part' && !state.parts[step.part]?.isWriting;
  return isPlain ? 'Looks good' : null;
}

function proceed(tour: Tour): void {
  const action = spaceAction(tour);
  if (action === 'Continue') tour.goOn();
  if (action === 'Looks good') {
    document.querySelector<HTMLElement>('[data-waits]')?.click();
  }
}

export function answerKeys({ step, state, payload }: Tour): string[] {
  if (step.kind !== 'check' || state.parts[step.part]?.pick !== null) return [];
  const check = payload.parts[step.part]?.check;
  return check?.kind === 'quiz'
    ? check.options.map((_, index) => String(index + 1))
    : [];
}

function answer(place: number): void {
  document.querySelectorAll<HTMLElement>('.option')[place]?.click();
}

const canWrite = ({ step, state }: Tour): boolean =>
  'part' in step && canComment(step, state);

function writeComment(tour: Tour): void {
  const { step } = tour;
  if (!('part' in step)) return;
  tour.changePart(step.part, { isWriting: true });
  document.querySelector<HTMLElement>('.stage textarea')?.focus();
}

function cancelReview(tour: Tour): void {
  if (!tour.state.review.isPosting) tour.changeReview({ confirming: null });
}

export function useTourKeys(tour: Tour): void {
  const useKey = (event: KeyboardEvent): void => {
    const { key, target, repeat } = event;
    if (!isForPage(event)) return;
    if (key === 'ArrowLeft') tour.goBack();
    if (key === 'ArrowRight') tour.goOn();
    if (key === 'Escape' && tour.state.review.confirming) return cancelReview(tour);
    if (letterOf(event) === 'c' && canWrite(tour)) {
      event.preventDefault();
      return writeComment(tour);
    }
    const place = answerKeys(tour).indexOf(key);
    if (place !== -1 && !repeat) return answer(place);
    const usesKeyItself =
      target instanceof Element && target.closest('button, a, summary');
    if ((key !== ' ' && key !== 'Enter') || repeat || usesKeyItself) return;
    event.preventDefault();
    proceed(tour);
  };
  onMount(() => document.addEventListener('keydown', useKey));
  onCleanup(() => document.removeEventListener('keydown', useKey));
}
