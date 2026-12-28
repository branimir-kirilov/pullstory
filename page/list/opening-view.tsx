import { createEffect, createSignal, Show } from 'solid-js';
import type { ListedPullRequest } from '../../src/github/review.ts';
import { Card, FinishedBanner, Stage } from '../shared/card.tsx';
import { ListButton, OutsideLink } from '../shared/controls.tsx';
import { DescriptionDialog } from '../shared/description.tsx';
import { readableTitle } from '../shared/format.ts';
import { Header, type PullRequestFacts } from '../tour/header-view.tsx';
import { CodeLines, Overview } from '../tour/overview.tsx';
import type { Opening, Screen } from './review-list.ts';
import { PartsSkeleton, Skeleton } from '../shared/skeleton.tsx';

const factsOf = (item: ListedPullRequest): PullRequestFacts => ({
  ...item,
  author: { login: item.author, name: item.authorName },
});

interface OpeningProps {
  opening: Opening;
  goToList: () => void;
  goOn: (next: Screen) => void;
}

export function OpeningView(props: OpeningProps) {
  const { item, preview, next } = props.opening;
  const facts = factsOf(item);
  const [isReading, setIsReading] = createSignal(false);

  createEffect(() => {
    const screen = next();
    if (screen && !isReading()) props.goOn(screen);
  });
  return (
    <Card step="opening" title={item.title}>
      <Show when={preview()}>
        {(known) => <FinishedBanner pullRequest={known().pullRequest} />}
      </Show>
      <div class="bars" aria-hidden="true">
        <i />
      </div>
      <Header
        pullRequest={facts}
        openDescription={preview() && (() => setIsReading(true))}
        goToList={props.goToList}
      />
      <Stage>
        <Overview pullRequest={facts} checks={item.checks} />
        <CodeLines preview={preview()} isArriving />
        <p class="summary">
          <Skeleton width="92%" />
          <Skeleton width="55%" />
        </p>
        <p class="small progress">
          <Skeleton width="130px" />
        </p>
        <PartsSkeleton />
      </Stage>
      <nav>
        <p class="button primary busy" role="status">
          Generating chapters...
          <small>This can take a minute for a big PR</small>
        </p>
      </nav>
      <Show when={isReading() && preview()}>
        {(known) => (
          <DescriptionDialog
            pullRequest={known().pullRequest}
            onClose={() => setIsReading(false)}
          />
        )}
      </Show>
    </Card>
  );
}

interface FailedProps {
  item: ListedPullRequest;
  reason: string;
  goToList: () => void;
  tryAgain: () => void;
}

export const FailedView = (props: FailedProps) => (
  <Card step="failed" title={props.item.title}>
    <header class="top">
      <ListButton goToList={props.goToList} />
    </header>
    <Stage>
      <h2>{readableTitle(props.item.title)}</h2>
      <p role="alert">{`No tour for this one. ${props.reason}`}</p>
      <div class="actions">
        <button type="button" class="button" onClick={() => props.tryAgain()}>
          Try again
        </button>
        <OutsideLink class="button primary" href={props.item.url}>
          Open on GitHub
        </OutsideLink>
      </div>
    </Stage>
  </Card>
);
