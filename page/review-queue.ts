import type { ListedPullRequest, Verdict } from '../src/review.ts';

export type ReviewQueue = readonly ListedPullRequest[];

export const withVerdict = (
  queue: ReviewQueue,
  index: number,
  verdict: Verdict,
): ReviewQueue =>
  queue.map((item, at) => (at === index ? { ...item, verdict } : item));

export function nextWaiting(queue: ReviewQueue, from: number): number | null {
  const waiting = queue.flatMap(({ verdict }, index) => (verdict ? [] : [index]));
  return (
    waiting.find((index) => index > from) ??
    waiting.find((index) => index !== from) ??
    null
  );
}
