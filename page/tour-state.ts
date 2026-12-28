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

export interface TourState {
  at: number;
  verdict: Verdict;
  message: string;
  parts: PartState[];
}

export const NEW_PART: PartState = {
  isRead: false,
  isRevealed: false,
  isAsking: false,
  question: '',
  pick: null,
};

export const startState = (parts: readonly PartOnPage[]): TourState => ({
  at: 0,
  verdict: 'comment',
  message: '',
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

export const withoutReview = (state: TourState): TourState => ({
  ...state,
  verdict: 'comment',
  message: '',
  parts: state.parts.map((part) =>
    hasQuestion(part)
      ? { ...part, question: '', isAsking: false, isRead: true }
      : part,
  ),
});
