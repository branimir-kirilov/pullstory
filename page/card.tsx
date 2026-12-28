import { createEffect, Show, type JSX } from "solid-js";
import type { PullRequest } from "../../src/shared/types.ts";
import type { Step } from "../tour/tour-state.ts";
import { finishedNote } from "../review/verdicts.ts";

interface CardProps {
  step: Step["kind"] | "list" | "opening" | "failed" | "problem";
  title: string;
  children: JSX.Element;
}

export function Card(props: CardProps) {
  createEffect(() => {
    document.title = props.title;
  });
  return (
    <main id="tour" data-step={props.step}>
      {props.children}
    </main>
  );
}

export const FinishedBanner = (props: { pullRequest: PullRequest }) => (
  <Show when={finishedNote(props.pullRequest)}>
    {(note) => (
      <p class="banner" role="note">
        {note()}
      </p>
    )}
  </Show>
);

export const Stage = (props: { children: JSX.Element }) => (
  <div class="stage">
    <div>{props.children}</div>
  </div>
);
