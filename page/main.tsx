import type { JSX } from 'solid-js';
import { reasonOf } from '../src/shared/reason.ts';
import { render } from 'solid-js/web';
import { loadList, loadTour } from './shared/api.ts';
import { ReviewListApp } from './app.tsx';
import { Card } from './shared/card.tsx';
import { listenForHotkeys } from './shared/hotkeys.ts';
import { ReviewList } from './list/review-list.ts';
import { TourView } from './tour/tour-view.tsx';
import { Tour } from './tour/tour.ts';

async function firstView(): Promise<() => JSX.Element> {
  try {
    const listing = await loadList();
    if (listing) {
      const list = new ReviewList(listing);
      return () => <ReviewListApp list={list} />;
    }
    const tour = new Tour(await loadTour(0), 0, null);
    return () => <TourView tour={tour} />;
  } catch (error) {
    const reason = reasonOf(error);
    return () => (
      <Card step="problem" title="pullstory">
        <p class="problem" role="alert">
          {reason}
        </p>
      </Card>
    );
  }
}

listenForHotkeys();
render(await firstView(), document.body);
