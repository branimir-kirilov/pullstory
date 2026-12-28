import type { Verdict } from '../../src/github/review.ts';
import type { PartOnPage } from '../../src/tour/tour-payload.ts';

export type Step =
  | { kind: 'map' }
  | { kind: 'part'; part: number }
  | { kind: 'check'; part: number }
  | { kind: 'finish' };

export interface PartState {
  isRead: boolean;
  looksGood: boolean;
  isWriting: boolean;
  comment: string;
  pick: number | null;
}

export interface ReviewState {
  message: string;
  confirming: Verdict | null;
  isPosting: boolean;
  problem: string | null;
  posted: { verdict: Verdict; url: string } | null;
}

export interface TourState {
  at: number;
  stepsRead: readonly number[];
  review: ReviewState;
  parts: PartState[];
}

export const NEW_PART: PartState = {
  isRead: false,
  looksGood: false,
  isWriting: false,
  comment: '',
  pick: null,
};

const NEW_REVIEW: ReviewState = {
  message: '',
  confirming: null,
  isPosting: false,
  problem: null,
  posted: null,
};

export const startState = (parts: readonly PartOnPage[]): TourState => ({
  at: 0,
  stepsRead: [],
  review: NEW_REVIEW,
  parts: parts.map(() => NEW_PART),
});

export const stepsOf = (parts: readonly PartOnPage[]): Step[] => [
  { kind: 'map' },
  ...parts.flatMap(({ check }, part): Step[] => [
    { kind: 'part', part },
    ...(check ? [{ kind: 'check', part } as const] : []),
  ]),
  { kind: 'finish' },
];

export const changePart = (
  state: TourState,
  index: number,
  change: Partial<PartState>,
): TourState => ({
  ...state,
  parts: state.parts.map((part, at) =>
    at === index ? { ...part, ...change } : part,
  ),
});

export const stopWriting = (state: TourState): TourState => ({
  ...state,
  parts: state.parts.map((part) => ({ ...part, isWriting: false })),
});

export const hasComment = (state: PartState | undefined): boolean =>
  Boolean(state?.comment.trim());

export const isGood = (state: PartState | undefined): boolean =>
  Boolean(state?.looksGood) && !hasComment(state);

export const isSeen = (state: PartState | undefined): boolean =>
  Boolean(state?.isRead) || hasComment(state);

export const isDone = (
  part: PartOnPage | undefined,
  state: PartState | undefined,
): boolean => isSeen(state) && (!part?.check || state?.pick !== null);

export const isReading = ({ at, stepsRead }: TourState): boolean =>
  !stepsRead.includes(at);

export const afterReadingStep = (state: TourState): TourState => ({
  ...state,
  stepsRead: [...state.stepsRead, state.at],
});

export function canGoOn(step: Step | undefined, { parts }: TourState): boolean {
  if (!step || step.kind === 'finish') return false;
  if (step.kind === 'map') return true;
  const state = parts[step.part];
  return step.kind === 'part' ? isSeen(state) : state?.pick !== null;
}

export function canComment(step: Step, { parts }: TourState): boolean {
  if (step.kind === 'part') return true;
  return step.kind === 'check' && parts[step.part]?.pick !== null;
}

export function nextOpenStep(
  steps: readonly Step[],
  parts: readonly PartOnPage[],
  state: TourState,
): number {
  return steps.findIndex(
    (step) =>
      (step.kind === 'part' && !isSeen(state.parts[step.part])) ||
      (step.kind === 'check' && !isDone(parts[step.part], state.parts[step.part])),
  );
}

export const changeReview = (
  state: TourState,
  change: Partial<ReviewState>,
): TourState => ({ ...state, review: { ...state.review, ...change } });

export const afterPosting = (
  state: TourState,
  posted: NonNullable<ReviewState['posted']>,
): TourState => ({
  ...state,
  review: { ...NEW_REVIEW, posted },
  parts: state.parts.map((part) =>
    hasComment(part)
      ? { ...part, comment: '', isWriting: false, isRead: true, looksGood: false }
      : part,
  ),
});
