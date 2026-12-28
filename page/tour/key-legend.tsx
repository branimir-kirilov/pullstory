import { For, Show } from 'solid-js';
import { answerKeys, spaceAction } from './tour-keys.ts';
import { canComment } from './tour-state.ts';
import type { Tour } from './tour.ts';

const Hint = (props: { keys: readonly string[]; label: string }) => (
  <span>
    <For each={props.keys}>{(name) => <kbd>{name}</kbd>}</For>
    {props.label}
  </span>
);

const WritingHints = () => (
  <>
    <Hint keys={['Enter']} label="Save and continue" />
    <Hint keys={['Shift', 'Enter']} label="New line" />
    <Hint keys={['Esc']} label="Cancel" />
  </>
);

const TourHints = (props: { tour: Tour }) => (
  <>
    <Hint keys={['\u2190', '\u2192']} label="Move" />
    <Show when={answerKeys(props.tour).length > 0}>
      <Hint keys={answerKeys(props.tour)} label="Answer" />
    </Show>
    <Show when={spaceAction(props.tour)}>
      {(action) => <Hint keys={['Space', 'Enter']} label={action()} />}
    </Show>
    <Show when={canComment(props.tour.step, props.tour.state)}>
      <Hint keys={['C']} label="Comment" />
    </Show>
  </>
);

export function KeyLegend(props: { tour: Tour }) {
  const isWriting = (): boolean =>
    props.tour.state.parts.some((part) => part.isWriting);
  return (
    <Show when={'part' in props.tour.step}>
      <div class="keys" role="note" aria-label="Keyboard shortcuts">
        <Show when={isWriting()} fallback={<TourHints tour={props.tour} />}>
          <WritingHints />
        </Show>
      </div>
    </Show>
  );
}
