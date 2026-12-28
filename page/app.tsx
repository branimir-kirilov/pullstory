import { onCleanup, onMount, Show } from 'solid-js';
import { ListView } from './list/list-view.tsx';
import { FailedView, OpeningView } from './list/opening-view.tsx';
import type { ReviewList, Screen } from './list/review-list.ts';
import { TourView } from './tour/tour-view.tsx';

function ScreenView(props: { list: ReviewList; screen: Screen }) {
  const { list, screen } = props;
  const goToList = (): void => list.showList();
  if (screen.kind === 'list') return <ListView list={list} />;
  if (screen.kind === 'tour') return <TourView tour={screen.tour} />;
  if (screen.kind === 'opening') {
    return (
      <OpeningView
        opening={screen}
        goToList={goToList}
        goOn={(next) => list.show(next)}
      />
    );
  }
  return (
    <FailedView
      item={screen.item}
      reason={screen.reason}
      goToList={goToList}
      tryAgain={() => list.open(screen.item.id)}
    />
  );
}

export function ReviewListApp(props: { list: ReviewList }) {
  onMount(() => onCleanup(props.list.keepFresh()));
  return (
    <Show when={props.list.screen()} keyed>
      {(screen) => <ScreenView list={props.list} screen={screen} />}
    </Show>
  );
}
