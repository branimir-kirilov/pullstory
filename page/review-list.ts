import type { ListedPullRequest, ReviewListing } from '../src/review.ts';
import type { Account } from '../src/types.ts';
import { loadTour } from './api.ts';
import { listScreen } from './list-view.ts';
import { failedScreen, openingScreen } from './opening-view.ts';
import { nextWaiting, withVerdict, type ReviewQueue } from './review-queue.ts';
import { showScreen, type Screen } from './screen.ts';
import { createTour } from './tour.ts';
import type { ListLinks } from './views.ts';

export class ReviewList {
  private readonly tours = new Map<number, Screen>();
  private readonly account: Account;
  private queue: ReviewQueue;

  constructor({ account, pullRequests }: ReviewListing) {
    this.account = account;
    this.queue = pullRequests;
  }

  show(): void {
    const root = listScreen(
      this.account,
      this.queue,
      (index) => this.tours.has(index),
      (index) => void this.open(index),
    );
    showScreen({ root, title: 'Waiting for your review' });
  }

  private async open(index: number): Promise<void> {
    const item = this.queue[index];
    if (!item) return this.show();
    const known = this.tours.get(index);
    if (known) return showScreen(known);
    const actions = {
      goToList: () => this.show(),
      tryAgain: () => void this.open(index),
    };
    const opening = openingScreen(item, actions);
    showScreen({ root: opening, title: item.title });
    const next = await this.load(index, item, actions);
    if (opening.isConnected) showScreen(next);
  }

  private async load(
    index: number,
    item: ListedPullRequest,
    actions: Parameters<typeof failedScreen>[2],
  ): Promise<Screen> {
    try {
      const payload = await loadTour(index);
      const known = this.tours.get(index);
      if (known) return known;
      const tour = createTour(payload, { index, list: this.linksFor(index) });
      this.tours.set(index, tour);
      return tour;
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      return { root: failedScreen(item, reason, actions), title: item.title };
    }
  }

  private linksFor(index: number): ListLinks {
    return {
      goToList: () => this.show(),
      goToNext: () => void this.open(nextWaiting(this.queue, index) ?? -1),
      hasNext: () => nextWaiting(this.queue, index) !== null,
      remember: (verdict) => {
        this.queue = withVerdict(this.queue, index, verdict);
      },
    };
  }
}
