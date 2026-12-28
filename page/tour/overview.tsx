import { Show } from 'solid-js';
import type { TourPreview } from '../../src/tour/tour-payload.ts';
import type { CheckResult } from '../../src/shared/types.ts';
import { Arriving } from '../shared/arriving.tsx';
import { Checks } from '../shared/checks.tsx';
import { formatNumber, readableTitle } from '../shared/format.ts';
import type { PullRequestFacts } from './header-view.tsx';
import { scopeNote } from './scope-note.ts';
import { Skeleton } from '../shared/skeleton.tsx';

const Counts = (props: { pullRequest: PullRequestFacts }) => {
  const { additions, deletions, changedFiles } = props.pullRequest;
  return (
    <p class="counts">
      <strong class="plus">{`+${formatNumber(additions)}`}</strong>
      <strong class="minus">{`\u2212${formatNumber(deletions)}`}</strong>
      <span>
        <strong>{formatNumber(changedFiles)}</strong>
        {changedFiles === 1 ? ' file' : ' files'}
      </span>
    </p>
  );
};

const LinesText = (props: { preview: TourPreview }) => (
  <Show
    when={scopeNote(props.preview.scope)}
    fallback={
      <>
        <strong>{formatNumber(props.preview.codeLines)}</strong>
        {' of the added lines are code.'}
      </>
    }
  >
    {(note) => note()}
  </Show>
);

interface OverviewProps {
  pullRequest: PullRequestFacts;
  checks: CheckResult | null;
}

export const Overview = (props: OverviewProps) => (
  <>
    <div class="heading">
      <h1>{readableTitle(props.pullRequest.title)}</h1>
      <Checks result={props.checks} />
    </div>
    <Counts pullRequest={props.pullRequest} />
  </>
);

interface CodeLinesProps {
  preview: TourPreview | null;
  isArriving?: boolean;
}

export const CodeLines = (props: CodeLinesProps) => (
  <Show
    when={props.preview}
    fallback={
      <p class="code-lines">
        <Skeleton width="280px" />
      </p>
    }
  >
    {(preview) => (
      <Arriving order={props.isArriving ? 0 : null}>
        <p class="code-lines">
          <LinesText preview={preview()} />
        </p>
      </Arriving>
    )}
  </Show>
);
