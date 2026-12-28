import type { Verdict } from '../src/review.ts';
import type { PartOnPage, TourPayload } from '../src/tour-payload.ts';
import type { PartState, TourState } from './tour-state.ts';

export interface TourActions {
  openPart: (part: number) => void;
  openCode: (part: number) => void;
  openReview: () => void;
  goToOpenStep: () => void;
  markRead: (part: number) => void;
  change: (part: number, change: Partial<PartState>) => void;
  writeQuestion: (part: number, question: string) => void;
  chooseVerdict: (verdict: Verdict) => void;
  writeMessage: (message: string) => void;
  clearReview: () => void;
}

export interface TourView {
  payload: TourPayload;
  state: TourState;
  actions: TourActions;
}

export interface PartView extends TourView {
  index: number;
  part: PartOnPage;
  partState: PartState;
}
