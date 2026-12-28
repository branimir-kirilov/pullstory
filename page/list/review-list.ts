import { createSignal } from 'solid-js';
import type { ListedPullRequest, ReviewListing } from '../../src/github/review.ts';
import type { TourPreview } from '../../src/tour/tour-payload.ts';
import type { Account } from '../../src/shared/types.ts';
import { loadPreview, loadTour, refreshList } from '../shared/api.ts';
import {
  nextWaiting,
  withLatest,
  withVerdict,
  type ReviewQueue,
} from './review-queue.ts';
import { Tour, type ListLinks } from '../tour/tour.ts';

const REFRESH_EVERY = 60_000;

const reasonOf = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

export interface Opening {
  kind: 'opening';
  item: ListedPullRequest;
  preview: () => TourPreview | null;
  next: () => Screen | null;
}

export type Screen =
  | { kind: 'list' }
  | Opening
  | { kind: 'failed'; item: ListedPullRequest; reason: string }
  | { kind: 'tour'; tour: Tour };

export interface LastCheck {
  at: number;
  problem: string | null;
}

export class ReviewList {
  readonly account: Account;
  readonly queue: () => ReviewQueue;
  readonly lastCheck: () => LastCheck;
  readonly screen: () => Screen;
  readonly show: (screen: Screen) => void;
  private readonly tours: () => ReadonlyMap<number, Tour>;
  private readonly setQueue: (queue: ReviewQueue) => void;
  private readonly setLastCheck: (check: LastCheck) => void;
  private readonly setTours: (tours: ReadonlyMap<number, Tour>) => void;

  constructor({ account, pullRequests }: ReviewListing) {
    this.account = account;
    [this.queue, this.setQueue] = createSignal<ReviewQueue>(pullRequests);
    [this.lastCheck, this.setLastCheck] = createSignal<LastCheck>({
      at: Date.now(),
      problem: null,
    });
    [this.screen, this.show] = createSignal<Screen>({ kind: 'list' });
    [this.tours, this.setTours] = createSignal<ReadonlyMap<number, Tour>>(new Map());
  }

  keepFresh(): () => void {
    const timer = setInterval(() => void this.refresh(), REFRESH_EVERY);
    const refreshOnReturn = (): void => {
      const isOld = Date.now() - this.lastCheck().at > REFRESH_EVERY / 4;
      if (!document.hidden && isOld) void this.refresh();
    };
    document.addEventListener('visibilitychange', refreshOnReturn);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refreshOnReturn);
    };
  }

  isOpened(id: number): boolean {
    return this.tours().has(id);
  }

  showList(): void {
    this.show({ kind: 'list' });
  }

  open(id: number): void {
    const item = this.queue().find((candidate) => candidate.id === id);
    if (!item) return this.showList();
    const known = this.tours().get(id);
    if (known) return this.show({ kind: 'tour', tour: known });
    const [preview, setPreview] = createSignal<TourPreview | null>(null);
    const [next, setNext] = createSignal<Screen | null>(null);
    this.show({ kind: 'opening', item, preview, next });
    loadPreview(id).then(setPreview).catch(reportError);
    this.load(item).then(setNext).catch(reportError);
  }

  private async refresh(): Promise<void> {
    try {
      const { pullRequests } = await refreshList();
      this.setQueue(withLatest(this.queue(), pullRequests));
      this.setLastCheck({ at: Date.now(), problem: null });
    } catch (error) {
      this.setLastCheck({ ...this.lastCheck(), problem: reasonOf(error) });
    }
  }

  private async load(item: ListedPullRequest): Promise<Screen> {
    const { id } = item;
    try {
      const payload = await loadTour(id);
      const tour = this.tours().get(id) ?? new Tour(payload, id, this.linksFor(id));
      this.setTours(new Map([...this.tours(), [id, tour]]));
      return { kind: 'tour', tour };
    } catch (error) {
      return { kind: 'failed', item, reason: reasonOf(error) };
    }
  }

  private linksFor(id: number): ListLinks {
    return {
      goToList: () => this.showList(),
      goToNext: () => this.open(nextWaiting(this.queue(), id) ?? -1),
      checks: () => this.queue().find((item) => item.id === id)?.checks ?? null,
      hasNext: () => nextWaiting(this.queue(), id) !== null,
      remember: (verdict) => this.setQueue(withVerdict(this.queue(), id, verdict)),
    };
  }
}
