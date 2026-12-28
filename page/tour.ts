import type { Verdict } from '../src/review.ts';
import type { PartOnPage, TourPayload } from '../src/tour-payload.ts';
import { codeView } from './code-view.ts';
import { throwConfetti } from './confetti.ts';
import { descriptionView } from './description.ts';
import { createDialog, type Dialog } from './dialog.ts';
import { element } from './dom.ts';
import { readableTitle } from './format.ts';
import { createFrame, type Frame } from './frame.ts';
import { postReview, reviewRequest } from './post-review.ts';
import { stepView } from './step-view.ts';
import {
  afterPosting,
  canGoOn,
  changePart,
  changeReview,
  nextOpenStep,
  startState,
  stepsOf,
  type ReviewState,
  type Step,
  type TourState,
} from './tour-state.ts';
import { whatIsMissing } from './verdicts.ts';
import type { TourActions } from './views.ts';

const partCodeView = ({ code, keyCode, files }: PartOnPage): Node[] => [
  ...(code.length > 0 ? code : [keyCode]).map((snippet) => codeView(snippet)),
  element('p', {}, 'All files in this part'),
  element('ul', {}, ...files.map((file) => element('li', {}, file))),
];

class Tour {
  private readonly steps: Step[];
  private readonly frame: Frame;
  private readonly dialog: Dialog = createDialog();
  private readonly actions: TourActions;
  private readonly payload: TourPayload;
  private state: TourState;

  constructor(root: HTMLElement, payload: TourPayload) {
    this.payload = payload;
    this.steps = stepsOf(payload.parts);
    this.state = startState(payload.parts);
    this.actions = this.createActions();
    this.frame = createFrame(root, payload, {
      goHome: () => this.goTo(0),
      goBack: () => this.goTo(this.state.at - 1),
      goOn: () => this.goOn(),
      openDescription: () => this.openDescription(),
    });
    root.append(this.dialog.node);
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
      markRead: (part) => {
        this.state = changePart(this.state, part, { isRead: true });
        this.goTo(this.state.at + 1);
      },
      change: (part, change) => {
        this.state = changePart(this.state, part, change);
        this.draw();
        if (change.isAsking) this.frame.stage.querySelector('textarea')?.focus();
      },
      writeQuestion: (part, question) => {
        this.state = changePart(this.state, part, { question });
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
      const { url } = await postReview(reviewRequest(this.state, verdict));
      this.state = afterPosting(this.state, { verdict, url });
      this.draw();
      if (verdict === 'approve') throwConfetti();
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
    this.frame.show(step, state, stepView(step, { payload, state, actions }));
  }

  private goTo(at: number): void {
    if (!this.steps[at]) return;
    this.state = { ...this.state, at };
    this.draw();
    this.frame.stage.scrollTop = 0;
  }

  private goOn(): void {
    if (this.step.kind === 'map') return this.startOrContinue();
    if (canGoOn(this.step, this.state)) this.goTo(this.state.at + 1);
  }

  private startOrContinue(): void {
    const open = nextOpenStep(this.steps, this.payload.parts, this.state);
    this.goTo(open === -1 ? this.steps.length - 1 : open);
  }

  private useKey({ key, target }: KeyboardEvent): void {
    if (this.dialog.node.open || target instanceof HTMLTextAreaElement) return;
    if (key === 'ArrowLeft') this.goTo(this.state.at - 1);
    if (key === 'ArrowRight') this.goOn();
  }
}

export function startTour(root: HTMLElement, payload: TourPayload): void {
  document.title = `PR ${payload.pullRequest.number}: ${payload.title}`;
  new Tour(root, payload);
}
