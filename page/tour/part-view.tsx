import { Show } from 'solid-js';
import type { PartOnPage } from '../../src/tour/tour-payload.ts';
import { CodeView } from '../code/code-view.tsx';
import { AddComment, CommentActions } from './comment-actions.tsx';
import { ReadingButton } from './reading-button.tsx';
import type { Tour } from './tour.ts';

interface PartViewProps {
  tour: Tour;
  index: number;
  part: PartOnPage;
  openCode: () => void;
}

export const PartView = (props: PartViewProps) => (
  <>
    <h2>{props.part.title}</h2>
    <dl>
      <Show when={props.part.before}>
        <dt>Before</dt>
        <dd>{props.part.before}</dd>
      </Show>
      <dt>Now</dt>
      <dd>{props.part.now}</dd>
    </dl>
    <CodeView snippet={props.part.keyCode} shortName />
    <button type="button" class="link" onClick={() => props.openCode()}>
      {`See all the ${props.tour.payload.scope === 'docs' ? 'text' : 'code'} for this chapter`}
    </button>
    <CommentActions tour={props.tour} part={props.index}>
      <div class="actions">
        <ReadingButton
          tour={props.tour}
          class="button primary"
          title="Space or Enter"
          onClick={() => props.tour.markGood(props.index)}
        >
          <kbd aria-hidden="true">Space</kbd>
          Looks good
        </ReadingButton>
        <AddComment tour={props.tour} part={props.index} />
      </div>
    </CommentActions>
  </>
);
