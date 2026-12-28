import { Show } from 'solid-js';
import type { CheckResult } from '../../src/shared/types.ts';

const TEXTS: Record<CheckResult, string> = {
  passed: 'Checks passed',
  failed: 'Checks failed',
  running: 'Checks running',
};

export const Checks = (props: { result: CheckResult | null }) => (
  <Show when={props.result}>
    {(result) => <span class={`checks ${result()}`}>{TEXTS[result()]}</span>}
  </Show>
);
