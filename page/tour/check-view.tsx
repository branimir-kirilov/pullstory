import { For, Show } from 'solid-js';
import type { CheckOnPage, FindLineOnPage } from '../../src/tour/tour-payload.ts';
import type { QuizCheck } from '../../src/tour/tour.ts';
import { CodeView } from '../code/code-view.tsx';
import { AddComment, CommentEditor, ContinueButton } from './comment-actions.tsx';
import { ReadingButton, resultOf } from './reading-button.tsx';
import type { Tour } from './tour.ts';

interface ChoicesProps<Check> {
  tour: Tour;
  check: Check;
  pick: number | null;
  choose: (pick: number) => void;
}

const Options = (props: ChoicesProps<QuizCheck>) => (
  <div class="actions single">
    <For each={props.check.options}>
      {(option, index) => (
        <ReadingButton
          tour={props.tour}
          class="button option"
          disabled={props.pick !== null}
          result={resultOf(index(), props.check.answer, props.pick)}
          onClick={() => props.choose(index())}
        >
          <kbd>{index() + 1}</kbd>
          <span>{option}</span>
        </ReadingButton>
      )}
    </For>
  </div>
);

const Lines = (props: ChoicesProps<FindLineOnPage>) => (
  <>
    <Show when={props.pick === null}>
      <p class="small">Tap the line in the code.</p>
    </Show>
    <CodeView
      snippet={props.check.code}
      shortName
      choice={{
        tour: props.tour,
        answer: props.check.answer,
        pick: props.pick,
        choose: props.choose,
      }}
    />
  </>
);

interface CheckViewProps {
  tour: Tour;
  index: number;
  title: string;
  check: CheckOnPage;
}

export function CheckView(props: CheckViewProps) {
  const { check } = props;
  const pick = (): number | null => props.tour.state.parts[props.index]?.pick ?? null;
  const choose = (choice: number): void =>
    props.tour.changePart(props.index, { pick: choice });
  return (
    <>
      <p class="small label">
        {`${check.kind === 'quiz' ? 'Quick check' : 'Find the line'}: ${props.title}`}
      </p>
      <h2>{check.question}</h2>
      {check.kind === 'quiz' ? (
        <Options tour={props.tour} check={check} pick={pick()} choose={choose} />
      ) : (
        <Lines tour={props.tour} check={check} pick={pick()} choose={choose} />
      )}
      <Show when={pick() !== null}>
        <p role="status">
          <strong>{pick() === check.answer ? 'Right. ' : 'Not quite. '}</strong>
          {check.why}
        </p>
        <Show
          when={!props.tour.state.parts[props.index]?.isWriting}
          fallback={<CommentEditor tour={props.tour} part={props.index} />}
        >
          <div class="actions answered">
            <ContinueButton tour={props.tour} />
            <AddComment tour={props.tour} part={props.index} />
          </div>
        </Show>
      </Show>
    </>
  );
}
