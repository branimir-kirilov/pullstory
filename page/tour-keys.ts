import { onCleanup, onMount } from 'solid-js';
import { canComment, canGoOn } from './tour-state.ts';
import type { Tour } from './tour.ts';

export function spaceAction({ step, state }: Tour): 'Next' | 'Looks good' | null {
  if (step.kind === 'map' || step.kind === 'finish') return null;
  if (canGoOn(step, state)) return 'Next';
  const isPlain = step.kind === 'part' && !state.parts[step.part]?.isWriting;
  return isPlain ? 'Looks good' : null;
}

function proceed(tour: Tour): void {
  const action = spaceAction(tour);
  if (action === 'Next') tour.goOn();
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

function writeComment(tour: Tour): void {
  const { step, state } = tour;
  if (!('part' in step) || !canComment(step, state)) return;
  tour.changePart(step.part, { isWriting: true });
  document.querySelector<HTMLElement>('.stage textarea')?.focus();
}

export function useTourKeys(tour: Tour): void {
  const useKey = (event: KeyboardEvent): void => {
    const { key, code, target, repeat } = event;
    if (document.querySelector('dialog[open]')) return;
    if (target instanceof HTMLTextAreaElement) return;
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (key === 'ArrowLeft') tour.goBack();
    if (key === 'ArrowRight') tour.goOn();
    if (code === 'KeyC' || key.toLowerCase() === 'c') {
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
