import type { TourPayload } from '../src/tour-payload.ts';
import { element } from './dom.ts';
import { startTour } from './tour.ts';

async function loadTour(): Promise<TourPayload> {
  const response = await fetch('/api/tour');
  if (!response.ok) throw new Error(`The tour did not load (${response.status}).`);
  return (await response.json()) as TourPayload;
}

const root = document.querySelector<HTMLElement>('#tour');
if (!root) throw new Error('The page has no #tour element.');

try {
  startTour(root, await loadTour());
} catch (error) {
  const reason = error instanceof Error ? error.message : String(error);
  root.replaceChildren(element('p', { className: 'problem', role: 'alert' }, reason));
}
