import type { ListedPullRequest, Verdict } from '../../src/github/review.ts';

export type ReviewQueue = readonly ListedPullRequest[];

export const withVerdict = (
  queue: ReviewQueue,
  id: number,
  verdict: Verdict,
): ReviewQueue =>
  queue.map((item) => (item.id === id ? { ...item, verdict } : item));

export function withLatest(
  queue: ReviewQueue,
  latest: ReviewQueue,
): ReviewQueue {
  const known = new Map(queue.map((item) => [JSON.stringify(item), item]));
  return latest.map((item) => known.get(JSON.stringify(item)) ?? item);
}

export function nextWaiting(queue: ReviewQueue, from: number): number | null {
  const place = queue.findIndex(({ id }) => id === from);
  const inOrder = [...queue.slice(place + 1), ...queue.slice(0, Math.max(place, 0))];
  return inOrder.find(({ verdict }) => !verdict)?.id ?? null;
}
