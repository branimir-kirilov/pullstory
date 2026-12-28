import type { PostedReview, ReviewRequest } from '../src/review.ts';
import { askedParts } from './review-text.ts';
import type { TourState } from './tour-state.ts';

export const reviewRequest = (state: TourState): ReviewRequest => ({
  verdict: state.verdict,
  message: state.message.trim(),
  questions: askedParts(state).map((part) => ({
    part,
    text: state.parts[part]?.question.trim() ?? '',
  })),
});

export async function postReview(review: ReviewRequest): Promise<PostedReview> {
  const response = await fetch('api/review', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(review),
  });
  if (!response.ok) throw new Error(await response.text());
  return (await response.json()) as PostedReview;
}
