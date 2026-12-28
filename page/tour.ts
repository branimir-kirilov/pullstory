import type { Verdict } from '../src/review.ts';
import type { PartOnPage, TourPayload } from '../src/tour-payload.ts';
import { postReview } from './api.ts';
import { codeView } from './code-view.ts';
import { throwConfetti } from './confetti.ts';
import { descriptionView } from './description.ts';
import { createDialog, type Dialog } from './dialog.ts';
import { element } from './dom.ts';
import { readableTitle } from './format.ts';
import { createFrame, type Frame } from './frame.ts';
import { endWait, READING_TIME, showWait, waitingButton } from './reading.ts';
import { reviewRequest } from './review-request.ts';
import { newRoot, type Screen } from './screen.ts';
import { stepView } from './step-view.ts';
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
  type ReviewState,
  type Step,
  type TourState,
} from './tour-state.ts';
import { whatIsMissing } from './verdicts.ts';
import type { ListLinks, TourActions } from './views.ts';

export interface TourPlace {
  index: number;
  list: ListLinks | null;
}

const partCodeView = ({ code, keyCode, files }: PartOnPage): Node[] => [
  ...(code.length > 0 ? code : [keyCode]).map((snippet) => codeView(snippet)),
  element('p', {}, 'All files in this part'),
  element('ul', {}, ...files.map((file) => element('li', {}, file))),
];

class Tour {
  readonly root = newRoot('map');
  private readonly place: TourPlace;
  private readonly steps: Step[];
  private readonly frame: Frame;
  private readonly dialog: Dialog = createDialog();
  private readonly actions: TourActions;
  private readonly payload: TourPayload;
  private state: TourState;
  private readingTimer = 0;
  private readingSince = 0;

  constructor(payload: TourPayload, place: TourPlace) {
    this.place = place;
    this.payload = payload;
    this.steps = stepsOf(payload.parts);
    this.state = startState(payload.parts);
    this.actions = this.createActions();
    this.frame = createFrame(this.root, payload, {
      goHome: () => this.goTo(0),
      goBack: () => this.goBack(),
      hasList: place.list !== null,
      goOn: () => this.goOn(),
      openDescription: () => this.openDescription(),
    });
    this.root.append(this.dialog.node);
    this.frame.stage.addEventListener('click', (event) => this.holdBack(event), true);
    document.addEventListener('keydown', (event) => this.useKey(event));
    this.goTo(0);
  }

  private get step(): Step {
    return this.steps[this.state.at] ?? { kind: 'map' };
  }

  private createActions(): TourActions {
    const { parts } = this.payload;
    return {
      openPart: (part) =>
        this.goTo(
          this.steps.findIndex((step) => step.kind === 'part' && step.part === part),
        ),
      openCode: (index) => {
        const part = parts[index];
        if (part) this.dialog.open(part.title, ...partCodeView(part));
      },
      goToOpenStep: () => this.goTo(nextOpenStep(this.steps, parts, this.state)),
      markGood: (part) => {
        this.state = changePart(this.state, part, { isRead: true, looksGood: true });
        this.goTo(this.state.at + 1);
      },
      change: (part, change) => {
        this.state = changePart(this.state, part, change);
        this.draw();
        if (change.isWriting) this.frame.stage.querySelector('textarea')?.focus();
      },
      writeComment: (part, comment) => {
        this.state = changePart(this.state, part, { comment });
        this.frame.showNavigation(this.step, this.state);
      },
      writeMessage: (message) => {
        this.state = changeReview(this.state, { message });
      },
      askToConfirm: (verdict) => this.askToConfirm(verdict),
      cancelReview: () => this.updateReview({ confirming: null }),
      sendReview: () => void this.sendReview(),
    };
  }

  private openDescription(): void {
    const { title, description } = this.payload.pullRequest;
    this.dialog.open(readableTitle(title), descriptionView(description));
  }

  private updateReview(change: Partial<ReviewState>): void {
    this.state = changeReview(this.state, change);
    this.draw();
  }

  private askToConfirm(verdict: Verdict): void {
    const problem = whatIsMissing(reviewRequest(this.state, verdict));
    this.updateReview({ problem, confirming: problem ? null : verdict });
    const { stage } = this.frame;
    stage.querySelector('.confirm')?.scrollIntoView({ block: 'nearest' });
    stage
      .querySelector<HTMLElement>(problem ? 'textarea.message' : '.confirm .cancel')
      ?.focus();
  }

  private async sendReview(): Promise<void> {
    const { confirming: verdict, isPosting } = this.state.review;
    if (!verdict || isPosting) return;
    this.updateReview({ isPosting: true });
    try {
      const { url } = await postReview(
        this.place.index,
        reviewRequest(this.state, verdict),
      );
      this.place.list?.remember(verdict);
      this.state = afterPosting(this.state, { verdict, url });
      this.draw();
      if (verdict === 'approve' && this.root.isConnected) throwConfetti();
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      this.updateReview({
        isPosting: false,
        confirming: null,
        problem: `Not sent. ${reason}`,
      });
    }
  }

  private draw(): void {
    const { payload, state, actions, step } = this;
    const { list } = this.place;
    this.frame.show(step, state, stepView(step, { payload, state, actions, list }));
  }

  private goTo(at: number): void {
    if (!this.steps[at]) return;
    this.state = { ...this.state, at };
    this.draw();
    this.frame.stage.scrollTop = 0;
    this.startReading();
  }

  private startReading(): void {
    clearTimeout(this.readingTimer);
    if (!isReading(this.state)) return;
    this.readingSince = performance.now();
    this.readingTimer = window.setTimeout(() => {
      this.state = afterReadingStep(this.state);
      endWait(this.frame.stage);
    }, READING_TIME);
  }

  private goBack(): void {
    if (this.step.kind === 'map') this.place.list?.goToList();
    else this.goTo(this.state.at - 1);
  }

  private goOn(): void {
    if (this.step.kind === 'map') return this.startOrContinue();
    if (canGoOn(this.step, this.state)) this.goTo(this.state.at + 1);
  }

  private startOrContinue(): void {
    const open = nextOpenStep(this.steps, this.payload.parts, this.state);
    this.goTo(open === -1 ? this.steps.length - 1 : open);
  }

  private holdBack(event: Event): void {
    const button = waitingButton(event.target);
    if (!button || !isReading(this.state)) return;
    event.stopPropagation();
    this.showWait(button);
  }

  private showWait(button: HTMLElement): void {
    const passed = performance.now() - this.readingSince;
    showWait(button, Math.max(0, READING_TIME - passed));
  }

  private proceed(): void {
    const { step, state } = this;
    if (step.kind === 'map' || step.kind === 'finish') return;
    if (canGoOn(step, state)) return this.goOn();
    const isPlain = step.kind === 'part' && !state.parts[step.part]?.isWriting;
    if (!isPlain) return;
    if (!isReading(state)) return this.actions.markGood(step.part);
    const button = this.frame.stage.querySelector<HTMLElement>('[data-waits]');
    if (button) this.showWait(button);
  }

  private useKey(event: KeyboardEvent): void {
    const { key, target, repeat } = event;
    if (!this.root.isConnected || this.dialog.node.open) return;
    if (target instanceof HTMLTextAreaElement) return;
    if (key === 'ArrowLeft') this.goTo(this.state.at - 1);
    if (key === 'ArrowRight') this.goOn();
    const usesKeyItself =
      target instanceof Element && target.closest('button, a, summary');
    if ((key !== ' ' && key !== 'Enter') || repeat || usesKeyItself) return;
    event.preventDefault();
    this.proceed();
  }
}

export function createTour(payload: TourPayload, place: TourPlace): Screen {
  const { root } = new Tour(payload, place);
  return { root, title: `PR ${payload.pullRequest.number}: ${payload.title}` };
}
