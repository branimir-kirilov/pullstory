import { checkView } from './check-view.ts';
import { finishView } from './finish-view.ts';
import { mapView } from './map-view.ts';
import { partView } from './part-view.ts';
import type { Step } from './tour-state.ts';
import type { TourView } from './views.ts';

export function stepView(step: Step, view: TourView): Node[] {
  if (step.kind === 'map') return mapView(view);
  if (step.kind === 'finish') return finishView(view);
  const part = view.payload.parts[step.part];
  const partState = view.state.parts[step.part];
  if (!part || !partState) return [];
  const partOfView = { ...view, index: step.part, part, partState };
  return step.kind === 'part' ? partView(partOfView) : checkView(partOfView);
}
