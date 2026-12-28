import type { ReviewRequest, Verdict } from '../../src/github/review.ts';
import { commentedParts } from './part-comments.ts';
import type { TourState } from '../tour/tour-state.ts';

export const reviewRequest = (
  state: TourState,
  verdict: Verdict,
): ReviewRequest => ({
  verdict,
  message: state.review.message.trim(),
  comments: commentedParts(state).map((part) => ({
    part,
    text: state.parts[part]?.comment.trim() ?? '',
  })),
});
