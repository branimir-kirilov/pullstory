import { createSignal } from 'solid-js';
import { reasonOf } from '../../src/shared/reason.ts';
import type { Verdict } from '../../src/github/review.ts';
import type { TourPayload } from '../../src/tour/tour-payload.ts';
import type { CheckResult } from '../../src/shared/types.ts';
import { postReview } from '../shared/api.ts';
import { reviewRequest } from '../review/review-request.ts';
import {
  afterPosting,
  afterReadingStep,
  canGoOn,
  changePart,
  changeReview,
  isReading,
  nextOpenStep,
  startState,
  stepsOf,
  stopWriting,
  type PartState,
  type ReviewState,
  type Step,
  type TourState,
} from './tour-state.ts';
import { whatIsMissing } from '../review/verdicts.ts';

export const READING_TIME = 1000;

export interface ListLinks {
  goToList: () => void;
  goToNext: () => void;
  hasNext: () => boolean;
  checks: () => CheckResult | null;
  remember: (verdict: Verdict) => void;
}

export class Tour {
  readonly payload: TourPayload;
  readonly list: ListLinks | null;
  private readonly id: number;
  private readonly steps: readonly Step[];
  private readonly readState: () => TourState;
  private readonly saveState: (state: TourState) => void;
  private isNew = true;
  private readingTimer = 0;
  private readingSince = 0;

  constructor(payload: TourPayload, id: number, list: ListLinks | null) {
    const [state, setState] = createSignal(startState(payload.parts));
    this.payload = payload;
    this.id = id;
    this.list = list;
    this.steps = stepsOf(payload.parts);
    this.readState = state;
    this.saveState = setState;
    this.startReading();
  }

  get state(): TourState {
    return this.readState();
  }

  get step(): Step {
    return this.steps[this.state.at] ?? { kind: 'map' };
  }

  get isReading(): boolean {
    return isReading(this.state);
  }

  get readingTimeLeft(): number {
    return Math.max(0, READING_TIME - (performance.now() - this.readingSince));
  }

  get checks(): CheckResult | null {
    return this.list?.checks() ?? this.payload.pullRequest.checks;
  }

  arrive(): boolean {
    const isArriving = this.isNew && this.list !== null;
    this.isNew = false;
    return isArriving;
  }

  goHome(): void {
    this.goTo(0);
  }

  goBack(): void {
    this.goTo(this.state.at - 1);
  }

  goOn(): void {
    if (this.step.kind === 'map') return this.goToOpenStep();
    if (canGoOn(this.step, this.state)) this.goTo(this.state.at + 1);
  }

  goToOpenStep(): void {
    const open = nextOpenStep(this.steps, this.payload.parts, this.state);
    this.goTo(open === -1 ? this.steps.length - 1 : open);
  }

  openPart(part: number): void {
    this.goTo(
      this.steps.findIndex((step) => step.kind === 'part' && step.part === part),
    );
  }

  markGood(part: number): void {
    this.changePart(part, { isRead: true, looksGood: true });
    this.goTo(this.state.at + 1);
  }

  changePart(part: number, change: Partial<PartState>): void {
    this.saveState(changePart(this.state, part, change));
  }

  changeReview(change: Partial<ReviewState>): void {
    this.saveState(changeReview(this.state, change));
  }

  askToConfirm(verdict: Verdict): void {
    const problem = whatIsMissing(reviewRequest(this.state, verdict));
    this.changeReview({ problem, confirming: problem ? null : verdict });
  }

  async sendReview(): Promise<void> {
    const { confirming: verdict, isPosting } = this.state.review;
    if (!verdict || isPosting) return;
    this.changeReview({ isPosting: true });
    try {
      const { url } = await postReview(this.id, reviewRequest(this.state, verdict));
      this.list?.remember(verdict);
      this.saveState(afterPosting(this.state, { verdict, url }));
    } catch (error) {
      const reason = reasonOf(error);
      this.changeReview({
        isPosting: false,
        confirming: null,
        problem: `Not sent. ${reason}`,
      });
    }
  }

  private goTo(at: number): void {
    if (!this.steps[at]) return;
    this.saveState({ ...stopWriting(this.state), at });
    this.startReading();
  }

  private startReading(): void {
    clearTimeout(this.readingTimer);
    if (!this.isReading) return;
    this.readingSince = performance.now();
    this.readingTimer = window.setTimeout(
      () => this.saveState(afterReadingStep(this.state)),
      READING_TIME,
    );
  }
}
