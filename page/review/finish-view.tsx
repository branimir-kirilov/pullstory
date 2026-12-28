import { For, Match, Show, Switch } from 'solid-js';
import type { TourPayload } from '../../src/tour/tour-payload.ts';
import { OutsideLink } from '../shared/controls.tsx';
import { countOf } from '../shared/format.ts';
import { commentedParts, opinionOf } from './part-comments.ts';
import { ReviewView } from './review-view.tsx';
import { hasComment, isDone, type ReviewState } from '../tour/tour-state.ts';
import type { ListLinks, Tour } from '../tour/tour.ts';
import { VERDICTS } from './verdicts.ts';

function Uncovered(props: { payload: TourPayload }) {
  const { uncovered, codeFiles, scope } = props.payload;
  const kind = scope === 'code' ? 'code file' : 'file';
  return (
    <Show
      when={uncovered.length > 0}
      fallback={<p>{`The tour covered every ${kind}.`}</p>}
    >
      <details>
        <summary>
          {`The tour didn\u2019t cover ${uncovered.length} of ${countOf(codeFiles, kind)}`}
        </summary>
        <ul>
          <For each={uncovered}>
            {({ path, added }) => <li>{`${path} (+${added})`}</li>}
          </For>
        </ul>
      </details>
    </Show>
  );
}

const OpenParts = (props: { count: number; goOn: () => void }) => (
  <>
    <h2>{`${countOf(props.count, 'chapter')} still open`}</h2>
    <p>You can send your review after the last one.</p>
    <div class="actions single">
      <button type="button" class="button primary" onClick={() => props.goOn()}>
        Go to the next one
      </button>
    </div>
  </>
);

const GoOnButton = (props: { list: ListLinks }) => (
  <div class="actions single">
    <button
      type="button"
      class="button primary"
      onClick={() =>
        props.list.hasNext() ? props.list.goToNext() : props.list.goToList()
      }
    >
      {props.list.hasNext() ? 'Review the next PR' : 'Back to the list'}
    </button>
  </div>
);

interface PostedProps {
  posted: NonNullable<ReviewState['posted']>;
  list: ListLinks | null;
}

const Posted = (props: PostedProps) => (
  <>
    <h2 role="status">{VERDICTS[props.posted.verdict].done}</h2>
    <OutsideLink class="link" href={props.posted.url}>
      See it on GitHub
    </OutsideLink>
    <Show when={props.list}>{(list) => <GoOnButton list={list()} />}</Show>
  </>
);

const Opinion = (props: { tour: Tour }) => (
  <>
    <h2>What do you think of this PR?</h2>
    <Show when={props.tour.payload.parts.length > 0}>
      <p>{`${opinionOf(props.tour.state)}.`}</p>
    </Show>
    <Show when={props.tour.payload.tryByHand}>
      <p>
        <strong>{'Try by hand: '}</strong>
        {props.tour.payload.tryByHand}
      </p>
    </Show>
    <Uncovered payload={props.tour.payload} />
  </>
);

export function FinishView(props: { tour: Tour }) {
  const commentedAtFirst = commentedParts(props.tour.state);
  const commented = (): number[] =>
    commentedAtFirst.filter((index) => {
      const part = props.tour.state.parts[index];
      return hasComment(part) || part?.isWriting;
    });
  const open = (): number =>
    props.tour.payload.parts.filter(
      (part, index) => !isDone(part, props.tour.state.parts[index]),
    ).length;
  const posted = () =>
    commented().length === 0 ? props.tour.state.review.posted : null;
  return (
    <Switch
      fallback={
        <>
          <Opinion tour={props.tour} />
          <ReviewView tour={props.tour} commented={commented()} />
        </>
      }
    >
      <Match when={open() > 0}>
        <OpenParts count={open()} goOn={() => props.tour.goToOpenStep()} />
      </Match>
      <Match when={posted()}>
        {(review) => <Posted posted={review()} list={props.tour.list} />}
      </Match>
    </Switch>
  );
}
