import { onCleanup, onMount } from 'solid-js';
import { canGoOn } from './tour-state.ts';
import type { Tour } from './tour.ts';

function proceed(tour: Tour): void {
  const { step, state } = tour;
  if (step.kind === 'map' || step.kind === 'finish') return;
  if (canGoOn(step, state)) return tour.goOn();
  const isPlain = step.kind === 'part' && !state.parts[step.part]?.isWriting;
  if (isPlain) document.querySelector<HTMLElement>('[data-waits]')?.click();
}

export function useTourKeys(tour: Tour, isBlocked: () => boolean): void {
  const useKey = (event: KeyboardEvent): void => {
    const { key, target, repeat } = event;
    if (isBlocked() || target instanceof HTMLTextAreaElement) return;
    if (key === 'ArrowLeft') tour.goBack();
    if (key === 'ArrowRight') tour.goOn();
    const usesKeyItself =
      target instanceof Element && target.closest('button, a, summary');
    if ((key !== ' ' && key !== 'Enter') || repeat || usesKeyItself) return;
    event.preventDefault();
    proceed(tour);
  };
  onMount(() => document.addEventListener('keydown', useKey));
  onCleanup(() => document.removeEventListener('keydown', useKey));
}
