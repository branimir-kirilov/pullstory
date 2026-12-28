import type { ListedPullRequest, ReviewListing } from '../src/review.ts';
import type { Account } from '../src/types.ts';
import { loadTour, refreshList } from './api.ts';
import { listScreen, type ListScreen } from './list-view.ts';
import { failedScreen, openingScreen } from './opening-view.ts';
import { nextWaiting, withVerdict, type ReviewQueue } from './review-queue.ts';
import { showScreen, type Screen } from './screen.ts';
import { createTour } from './tour.ts';
import type { ListLinks } from './views.ts';

const REFRESH_EVERY = 60_000;

const reasonOf = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

export class ReviewList {
  private readonly tours = new Map<number, Screen>();
  private readonly account: Account;
  private queue: ReviewQueue;
  private lastCheck = Date.now();
  private problem: string | null = null;
  private screen: ListScreen | null = null;

  constructor({ account, pullRequests }: ReviewListing) {
    this.account = account;
    this.queue = pullRequests;
  }

  start(): void {
    this.show();
    setInterval(() => void this.refresh(), REFRESH_EVERY);
    document.addEventListener('visibilitychange', () => {
      const isOld = Date.now() - this.lastCheck > REFRESH_EVERY / 4;
      if (!document.hidden && isOld) void this.refresh();
    });
  }

  private show(): void {
    const waiting = this.queue.filter(({ verdict }) => !verdict).length;
    this.screen = listScreen(
      this.account,
      this.queue,
      (id) => this.tours.has(id),
      (id) => void this.open(id),
    );
    this.screen.showCheck(this.lastCheck, this.problem);
    showScreen({
      root: this.screen.root,
      title: `${waiting ? `(${waiting}) ` : ''}Waiting for your review`,
    });
  }

  private async refresh(): Promise<void> {
    const before = JSON.stringify(this.queue);
    try {
      this.queue = (await refreshList()).pullRequests;
      this.lastCheck = Date.now();
      this.problem = null;
    } catch (error) {
      this.problem = reasonOf(error);
    }
    if (!this.screen?.root.isConnected) return;
    if (JSON.stringify(this.queue) === before) {
      return this.screen.showCheck(this.lastCheck, this.problem);
    }
    const place = this.screen.stage.scrollTop;
    this.show();
    this.screen.stage.scrollTop = place;
  }

  private async open(id: number): Promise<void> {
    const item = this.queue.find((candidate) => candidate.id === id);
    if (!item) return this.show();
    const known = this.tours.get(id);
    if (known) return showScreen(known);
    const actions = {
      goToList: () => this.show(),
      tryAgain: () => void this.open(id),
    };
    const opening = openingScreen(item, actions);
    showScreen({ root: opening, title: item.title });
    const next = await this.load(item, actions);
    if (opening.isConnected) showScreen(next);
  }

  private async load(
    item: ListedPullRequest,
    actions: Parameters<typeof failedScreen>[2],
  ): Promise<Screen> {
    const { id } = item;
    try {
      const payload = await loadTour(id);
      const known = this.tours.get(id);
      if (known) return known;
      const tour = createTour(payload, { index: id, list: this.linksFor(id) });
      this.tours.set(id, tour);
      return tour;
    } catch (error) {
      return { root: failedScreen(item, reasonOf(error), actions), title: item.title };
    }
  }

  private linksFor(id: number): ListLinks {
    return {
      goToList: () => this.show(),
      goToNext: () => void this.open(nextWaiting(this.queue, id) ?? -1),
      hasNext: () => nextWaiting(this.queue, id) !== null,
      remember: (verdict) => {
        this.queue = withVerdict(this.queue, id, verdict);
      },
    };
  }
}
