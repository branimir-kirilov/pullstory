import type { PartOnPage, TourPayload } from '../src/tour-payload.ts';
import { codeView } from './code-view.ts';
import { throwConfetti } from './confetti.ts';
import { descriptionView } from './description.ts';
import { createDialog, type Dialog } from './dialog.ts';
import { element } from './dom.ts';
import { readableTitle } from './format.ts';
import { createFrame, type Frame } from './frame.ts';
import { postedView, reviewView } from './review-view.ts';
import { stepView } from './step-view.ts';
import {
  canGoOn,
  changePart,
  nextOpenStep,
  startState,
  stepsOf,
  withoutReview,
  type Step,
  type TourState,
} from './tour-state.ts';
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
  private hasCelebrated = false;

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
      openReview: () => this.openReview(),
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
      chooseVerdict: (verdict) => {
        this.state = { ...this.state, verdict };
      },
      writeMessage: (message) => {
        this.state = { ...this.state, message };
      },
      clearReview: () => {
        this.state = withoutReview(this.state);
        this.draw();
      },
    };
  }

  private openDescription(): void {
    const { title, description } = this.payload.pullRequest;
    this.dialog.open(readableTitle(title), descriptionView(description));
  }

  private openReview(): void {
    const { payload, actions } = this;
    const readState = (): TourState => this.state;
    this.dialog.open(
      'Check your review',
      ...reviewView({
        payload,
        actions,
        readState,
        showPosted: (url) => this.showPosted(url),
      }),
    );
  }

  private showPosted(url: string): void {
    const { verdict } = this.state;
    this.actions.clearReview();
    this.dialog.open('Posted', ...postedView(verdict, url));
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
    this.celebrate();
  }

  private goOn(): void {
    if (canGoOn(this.step, this.state)) this.goTo(this.state.at + 1);
  }

  private celebrate(): void {
    const isOver =
      this.step.kind === 'finish' &&
      nextOpenStep(this.steps, this.payload.parts, this.state) === -1;
    if (!isOver || this.hasCelebrated) return;
    this.hasCelebrated = true;
    throwConfetti();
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
