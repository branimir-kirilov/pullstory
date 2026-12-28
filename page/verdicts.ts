import type { ReviewRequest, Verdict } from '../src/review.ts';
import type { TourPayload } from '../src/tour-payload.ts';

interface VerdictTexts {
  label: string;
  question: string;
  confirm: string;
  busy: string;
  done: string;
}

export const VERDICTS: Record<Verdict, VerdictTexts> = {
  approve: {
    label: 'Approve',
    question: 'Approve',
    confirm: 'Yes, approve',
    busy: 'Approving...',
    done: 'You approved this PR',
  },
  'request-changes': {
    label: 'Request changes',
    question: 'Request changes on',
    confirm: 'Yes, request changes',
    busy: 'Sending...',
    done: 'You requested changes on this PR',
  },
  comment: {
    label: 'Comment',
    question: 'Comment on',
    confirm: 'Yes, comment',
    busy: 'Sending...',
    done: 'Your comment is on the PR',
  },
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
    return 'First write what has to change.';
  }
  return verdict === 'comment' && !message && questions.length === 0
    ? 'First write a message, or ask about a part.'
    : null;
}

export const unseenFiles = ({
  pullRequest,
  codeFiles,
  uncovered,
}: TourPayload): number =>
  Math.max(0, pullRequest.changedFiles - (codeFiles - uncovered.length));
