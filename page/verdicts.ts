import type { TourPayload } from '../src/tour-payload.ts';
import type { ReviewRequest, Verdict } from '../src/review.ts';

export const VERDICTS: Record<Verdict, { label: string; button: string }> = {
  comment: { label: 'Comment', button: 'Post to GitHub' },
  approve: { label: 'Approve', button: 'Approve' },
  'request-changes': { label: 'Request changes', button: 'Request changes' },
};

export function whyOnlyComment({
  pullRequest,
  reviewer,
}: TourPayload): string | null {
  const { author, state } = pullRequest;
  if (state !== 'OPEN') {
    return `The pull request is ${state.toLowerCase()}, so you can only comment.`;
  }
  return author.login.toLowerCase() === reviewer.toLowerCase()
    ? 'This is your own pull request, so you can only comment.'
    : null;
}

export function whatIsMissing({
  verdict,
  message,
  questions,
}: ReviewRequest): string | null {
  if (verdict === 'request-changes' && !message) {
    return 'Write a message that says what has to change.';
  }
  return verdict === 'comment' && !message && questions.length === 0
    ? 'Write a message, or ask about a part, to post something.'
    : null;
}

export const unseenFiles = ({
  pullRequest,
  codeFiles,
  uncovered,
}: TourPayload): number =>
  Math.max(0, pullRequest.changedFiles - (codeFiles - uncovered.length));
