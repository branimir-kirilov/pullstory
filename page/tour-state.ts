import type { Verdict } from '../src/review.ts';
import type { PartOnPage } from '../src/tour-payload.ts';

export type Step =
  | { kind: 'map' }
  | { kind: 'part'; part: number }
  | { kind: 'check'; part: number }
  | { kind: 'finish' };

export interface PartState {
  isRead: boolean;
  isRevealed: boolean;
  isAsking: boolean;
  question: string;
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
  review: ReviewState;
  parts: PartState[];
}

export const NEW_PART: PartState = {
  isRead: false,
  isRevealed: false,
  isAsking: false,
  question: '',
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

export const hasQuestion = (state: PartState | undefined): boolean =>
  Boolean(state?.question.trim());

export const isSeen = (state: PartState | undefined): boolean =>
  Boolean(state?.isRead) || hasQuestion(state);

export const isDone = (
  part: PartOnPage | undefined,
  state: PartState | undefined,
): boolean => isSeen(state) && (!part?.check || state?.pick !== null);

export function canGoOn(step: Step | undefined, { parts }: TourState): boolean {
  if (!step || step.kind === 'finish') return false;
  if (step.kind === 'map') return true;
  const state = parts[step.part];
  return step.kind === 'part' ? isSeen(state) : state?.pick !== null;
}

export function hidesNow(parts: readonly PartOnPage[]): boolean[] {
  return parts.reduce<boolean[]>(
    (hidden, { check, before }) => [
      ...hidden,
      !check && Boolean(before) && !hidden.at(-1),
    ],
    [],
  );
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
    hasQuestion(part)
      ? { ...part, question: '', isAsking: false, isRead: true }
      : part,
  ),
});
