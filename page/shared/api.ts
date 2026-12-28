import type {
  PostedReview,
  ReviewListing,
  ReviewRequest,
} from '../../src/github/review.ts';
import type { TourPayload, TourPreview } from '../../src/tour/tour-payload.ts';

async function call<Answer>(path: string, options?: RequestInit): Promise<Answer> {
  const response = await fetch(path, options);
  if (!response.ok) throw new Error(await response.text());
  return (await response.json()) as Answer;
}

export const loadList = (): Promise<ReviewListing | null> => call('api/list');

export const refreshList = (): Promise<ReviewListing> => call('api/refresh');

export const loadPreview = (index: number): Promise<TourPreview> =>
  call(`api/preview/${index}`);

export const loadTour = (index: number): Promise<TourPayload> =>
  call(`api/tour/${index}`);

export const postReview = (
  index: number,
  review: ReviewRequest,
): Promise<PostedReview> =>
  call(`api/review/${index}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(review),
  });
