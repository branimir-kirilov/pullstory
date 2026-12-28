import { createEffect, createMemo, createSignal, For, on, Show } from 'solid-js';
import type { PartOnPage } from '../../src/tour/tour-payload.ts';
import { Card, FinishedBanner, Stage } from '../shared/card.tsx';
import { CheckView } from './check-view.tsx';
import { CodeView } from '../code/code-view.tsx';
import { throwConfetti } from '../review/confetti.ts';
import { DescriptionDialog } from '../shared/description.tsx';
import { Dialog } from '../shared/dialog.tsx';
import { FinishView } from '../review/finish-view.tsx';
import { Header } from './header-view.tsx';
import { KeyLegend } from './key-legend.tsx';
import { MapView } from './map-view.tsx';
import { PartView } from './part-view.tsx';
import { useTourKeys } from './tour-keys.ts';
import { canGoOn, isDone, isSeen, type Step } from './tour-state.ts';
import type { Tour } from './tour.ts';

type Opened = 'nothing' | 'description' | PartOnPage;

function startLabel({ payload, state }: Tour): string {
  if (!state.parts.some(isSeen)) return 'Start the review';
  return payload.parts.every((part, index) => isDone(part, state.parts[index]))
    ? 'Finish the review'
    : 'Continue the review';
}

const Bars = (props: { tour: Tour }) => (
  <div class="bars">
    <For each={props.tour.payload.parts}>
      {(part, index) => (
        <button
          type="button"
          title={part.title}
          aria-label={`Chapter ${index() + 1}: ${part.title}`}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => props.tour.openPart(index())}
          classList={{
            done: isDone(part, props.tour.state.parts[index()]),
            current: 'part' in props.tour.step && props.tour.step.part === index(),
          }}
        />
      )}
    </For>
  </div>
);

function Navigation(props: { tour: Tour }) {
  const isHome = (): boolean => props.tour.step.kind === 'map';
  return (
    <nav>
      <button type="button" hidden={isHome()} onClick={() => props.tour.goBack()}>
        Back
      </button>
      <KeyLegend tour={props.tour} />
      <button
        type="button"
        class={isHome() ? 'button primary' : ''}
        disabled={!canGoOn(props.tour.step, props.tour.state)}
        onClick={() => props.tour.goOn()}
      >
        {isHome() ? startLabel(props.tour) : 'Next'}
      </button>
    </nav>
  );
}

const PartCode = (props: { part: PartOnPage }) => (
  <>
    <For each={props.part.code.length > 0 ? props.part.code : [props.part.keyCode]}>
      {(snippet) => <CodeView snippet={snippet} />}
    </For>
    <p>All files in this chapter</p>
    <ul>
      <For each={props.part.files}>{(file) => <li>{file}</li>}</For>
    </ul>
  </>
);

interface StepViewProps {
  tour: Tour;
  step: Step;
  openCode: (part: PartOnPage) => void;
}

function StepView(props: StepViewProps) {
  const { tour, step } = props;
  if (step.kind === 'map') return <MapView tour={tour} />;
  if (step.kind === 'finish') return <FinishView tour={tour} />;
  const part = tour.payload.parts[step.part];
  if (!part) return null;
  if (step.kind === 'check') {
    return part.check ? (
      <CheckView tour={tour} index={step.part} title={part.title} check={part.check} />
    ) : null;
  }
  return (
    <PartView
      tour={tour}
      index={step.part}
      part={part}
      openCode={() => props.openCode(part)}
    />
  );
}

const TourDialog = (props: { tour: Tour; opened: Opened; close: () => void }) => (
  <Show when={props.opened !== 'nothing' && props.opened} keyed>
    {(opened) =>
      opened === 'description' ? (
        <DescriptionDialog
          pullRequest={props.tour.payload.pullRequest}
          onClose={props.close}
        />
      ) : (
        <Dialog title={opened.title} onClose={props.close}>
          <PartCode part={opened} />
        </Dialog>
      )
    }
  </Show>
);

export function TourView(props: { tour: Tour }) {
  const { tour } = props;
  const { pullRequest, title, parts } = tour.payload;
  const [opened, setOpened] = createSignal<Opened>('nothing');
  const step = createMemo(() => tour.step);
  const posted = createMemo(() => tour.state.review.posted);

  const position = (): string => {
    const current = step();
    return 'part' in current ? `Chapter ${current.part + 1} of ${parts.length}` : '';
  };

  useTourKeys(tour);
  createEffect(
    on(
      posted,
      (review) => {
        if (review?.verdict === 'approve') throwConfetti();
      },
      { defer: true },
    ),
  );
  return (
    <Card step={step().kind} title={`PR ${pullRequest.number}: ${title}`}>
      <FinishedBanner pullRequest={pullRequest} />
      <Bars tour={tour} />
      <Header
        pullRequest={pullRequest}
        position={position()}
        openDescription={() => setOpened('description')}
        goHome={step().kind === 'map' ? null : () => tour.goHome()}
        goToList={tour.list && tour.list.goToList}
      />
      <Show when={step()} keyed>
        {(current) => (
          <Stage>
            <StepView tour={tour} step={current} openCode={(part) => setOpened(part)} />
          </Stage>
        )}
      </Show>
      <Navigation tour={tour} />
      <TourDialog tour={tour} opened={opened()} close={() => setOpened('nothing')} />
    </Card>
  );
}
