import type { Verdict } from '../src/review.ts';
import type { PartOnPage, TourPayload } from '../src/tour-payload.ts';
import type { PartState, TourState } from './tour-state.ts';

export interface TourActions {
  openPart: (part: number) => void;
  openCode: (part: number) => void;
  goToOpenStep: () => void;
  markGood: (part: number) => void;
  change: (part: number, change: Partial<PartState>) => void;
  writeComment: (part: number, comment: string) => void;
  writeMessage: (message: string) => void;
  askToConfirm: (verdict: Verdict) => void;
  cancelReview: () => void;
  sendReview: () => void;
}

export interface ListLinks {
  goToList: () => void;
  goToNext: () => void;
  hasNext: () => boolean;
  remember: (verdict: Verdict) => void;
}

export interface TourView {
  payload: TourPayload;
  state: TourState;
  actions: TourActions;
  list: ListLinks | null;
}

export interface PartView extends TourView {
  index: number;
  part: PartOnPage;
  partState: PartState;
}
