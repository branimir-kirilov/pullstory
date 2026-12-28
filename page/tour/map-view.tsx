import { For, Show } from 'solid-js';
import type { PartOnPage } from '../../src/tour/tour-payload.ts';
import { Arriving } from '../shared/arriving.tsx';
import { countOf } from '../shared/format.ts';
import { CodeLines, Overview } from './overview.tsx';
import { hasComment, isDone, isGood, isSeen, type PartState } from './tour-state.ts';
import type { Tour } from './tour.ts';

function progressOf(part: PartOnPage, state: PartState | undefined): string {
  const mark = isDone(part, state) ? '\u2713 ' : '';
  if (hasComment(state)) return `${mark}Commented`;
  if (mark) return `${mark}${isGood(state) ? 'Looks good' : 'Done'}`;
  return isSeen(state) ? 'Check left' : countOf(part.files.length, 'file');
}

export function MapView(props: { tour: Tour }) {
  const { payload } = props.tour;
  const { parts } = payload;
  const isArriving = props.tour.arrive();
  const orderOf = (place: number): number | null => (isArriving ? place : null);
  const isDoneAt = (index: number): boolean =>
    isDone(parts[index], props.tour.state.parts[index]);
  const done = (): number => parts.filter((_, index) => isDoneAt(index)).length;
  return (
    <>
      <Overview pullRequest={payload.pullRequest} checks={props.tour.checks} />
      <CodeLines preview={payload} />
      <Show when={payload.summary}>
        <Arriving order={orderOf(0)}>
          <p class="summary">{payload.summary}</p>
        </Arriving>
      </Show>
      <Show when={parts.length > 0}>
        <p class="small progress">
          <strong>{`${done()} of ${parts.length}`}</strong>
          {' chapters done'}
        </p>
      </Show>
      <ol class="parts">
        <For each={parts}>
          {(part, index) => (
            <li>
              <Arriving order={orderOf(index() + 1)}>
                <button type="button" onClick={() => props.tour.openPart(index())}>
                  <span>{index() + 1}</span>
                  {part.title}
                  <em classList={{ done: isDoneAt(index()) }}>
                    {progressOf(part, props.tour.state.parts[index()])}
                  </em>
                </button>
              </Arriving>
            </li>
          )}
        </For>
      </ol>
    </>
  );
}
