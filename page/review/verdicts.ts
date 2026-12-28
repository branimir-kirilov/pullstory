import type { ReviewRequest, Verdict } from '../../src/github/review.ts';
import type { TourPayload } from '../../src/tour/tour-payload.ts';
import type { PullRequest } from '../../src/shared/types.ts';

interface VerdictTexts {
  hotkey: string;
  label: string;
  question: string;
  confirm: string;
  busy: string;
  done: string;
  short: string;
}

export const VERDICTS: Record<Verdict, VerdictTexts> = {
  approve: {
    hotkey: 'a',
    label: 'Approve',
    question: 'Approve',
    confirm: 'Yes, approve',
    busy: 'Approving...',
    done: 'You approved this PR',
    short: 'Approved',
  },
  'request-changes': {
    hotkey: 'r',
    label: 'Request changes',
    question: 'Request changes on',
    confirm: 'Yes, request changes',
    busy: 'Sending...',
    done: 'You requested changes on this PR',
    short: 'Changes requested',
  },
  comment: {
    hotkey: 'c',
    label: 'Comment',
    question: 'Comment on',
    confirm: 'Yes, comment',
    busy: 'Sending...',
    done: 'Your comment is on the PR',
    short: 'Commented',
  },
};

export const finishedNote = ({ state }: PullRequest): string | null =>
  state === 'OPEN'
    ? null
    : `This PR is already ${state.toLowerCase()}. You can only comment on it.`;

export function whyOnlyComment({
  pullRequest,
  reviewer,
}: TourPayload): string | null {
  const { author } = pullRequest;
  const finished = finishedNote(pullRequest);
  if (finished) return finished;
  return author.login.toLowerCase() === reviewer.toLowerCase()
    ? 'This is your own pull request, so you can only comment.'
    : null;
}

export function whatIsMissing({
  verdict,
  message,
  comments,
}: ReviewRequest): string | null {
  if (verdict === 'request-changes' && !message) {
    return 'First write what has to change.';
  }
  return verdict === 'comment' && !message && comments.length === 0
    ? 'First write a message, or comment on a chapter.'
    : null;
}

export const unseenFiles = ({
  pullRequest,
  codeFiles,
  uncovered,
}: TourPayload): number =>
  Math.max(0, pullRequest.changedFiles - (codeFiles - uncovered.length));
