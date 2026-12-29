import assert from 'node:assert/strict';
import { test } from 'node:test';
import { finishedNote, unseenFiles, whatIsMissing, whyOnlyComment } from '../page/review/verdicts.ts';
import { opinionOf } from '../page/review/part-comments.ts';
import { reviewRequest } from '../page/review/review-request.ts';
import { SAMPLE, SAMPLE_CHECKED } from './sample-tour.ts';
import {
  afterPosting,
  afterReadingStep,
  canComment,
  canGoOn,
  changePart,
  changeReview,
  isReading,
  nextOpenStep,
  startState,
  stepsOf,
  stopWriting,
} from '../page/tour/tour-state.ts';

const { parts } = SAMPLE;
const steps = stepsOf(parts);
const start = startState(parts);

test('has a sample that passes the checks', () => {
  assert.deepEqual(SAMPLE_CHECKED.problems, []);
  assert.deepEqual(SAMPLE.uncovered, [
    { path: 'src/reports/monthly.ts', changed: 1, unseen: 1 },
  ]);
  assert.equal(SAMPLE.parts[0]?.keyCode.line, 12);
});

test('puts a check right after its part', () => {
  assert.deepEqual(
    steps.map(({ kind }) => kind),
    ['map', 'part', 'part', 'check', 'part', 'check', 'finish'],
  );
});

test('goes on only after the reader has responded', () => {
  const [, part, , check] = steps;
  assert.equal(canGoOn(steps[0], start), true);
  assert.equal(canGoOn(part, start), false);
  assert.equal(canGoOn(part, changePart(start, 0, { isRead: true })), true);
  assert.equal(canGoOn(part, changePart(start, 0, { comment: 'Why?' })), true);
  assert.equal(canGoOn(part, changePart(start, 0, { comment: '  ' })), false);
  assert.equal(canGoOn(check, start), false);
  assert.equal(canGoOn(check, changePart(start, 1, { pick: 0 })), true);
});

test('takes a comment on a chapter, and on a check after the answer', () => {
  const answered = changePart(start, 1, { pick: 0 });
  assert.deepEqual(
    steps.map((step) => canComment(step, start)),
    [false, true, true, false, true, false, false],
  );
  assert.equal(steps[3] && canComment(steps[3], answered), true);
});

test('closes the comment box on the way to another card, and keeps the text', () => {
  const writing = changePart(start, 0, { isWriting: true, comment: 'Why?' });
  const [first] = stopWriting(writing).parts;
  assert.deepEqual([first?.isWriting, first?.comment], [false, 'Why?']);
});

test('gives time to read each step once', () => {
  const read = afterReadingStep({ ...start, at: 1 });
  assert.equal(isReading({ ...start, at: 1 }), true);
  assert.equal(isReading(read), false);
  assert.equal(isReading({ ...read, at: 2 }), true);
});

test('finds what is still open', () => {
  const read = changePart(start, 0, { isRead: true });
  const second = changePart(read, 1, { isRead: true });
  const all = changePart(
    changePart(second, 1, { pick: 0 }),
    2,
    { isRead: true, pick: 0 },
  );
  assert.equal(nextOpenStep(steps, parts, read), 2);
  assert.equal(nextOpenStep(steps, parts, second), 3);
  assert.equal(nextOpenStep(steps, parts, all), -1);
});

test('sends the comments with their part, and the message', () => {
  const asked = changePart(start, 1, { comment: ' Why once? ' });
  const state = changeReview(asked, { message: ' Hi ' });
  assert.deepEqual(reviewRequest(state, 'comment'), {
    verdict: 'comment',
    message: 'Hi',
    comments: [{ part: 1, text: 'Why once?' }],
  });
});

test('offers only a comment on an own or a finished pull request', () => {
  const { pullRequest } = SAMPLE;
  assert.equal(whyOnlyComment(SAMPLE), null);
  assert.match(
    whyOnlyComment({ ...SAMPLE, reviewer: 'Mira-Example' }) ?? '',
    /your own/,
  );
  assert.match(
    whyOnlyComment({ ...SAMPLE, pullRequest: { ...pullRequest, state: 'MERGED' } }) ??
      '',
    /merged/,
  );
});

test('says when the pull request is merged or closed', () => {
  const { pullRequest } = SAMPLE;
  assert.equal(finishedNote(pullRequest), null);
  assert.match(finishedNote({ ...pullRequest, state: 'MERGED' }) ?? '', /already merged/);
  assert.match(finishedNote({ ...pullRequest, state: 'CLOSED' }) ?? '', /already closed/);
});

test('needs a reason to request changes, and none to approve', () => {
  const empty = { message: '', comments: [] };
  assert.equal(whatIsMissing({ verdict: 'approve', ...empty }), null);
  assert.ok(whatIsMissing({ verdict: 'request-changes', ...empty }));
  assert.ok(whatIsMissing({ verdict: 'comment', ...empty }));
});

test('counts the files that the tour did not show', () => {
  assert.equal(unseenFiles(SAMPLE), 21);
});

test('sums up what the reader thinks of the parts', () => {
  const good = { isRead: true, looksGood: true };
  const first = changePart(start, 0, good);
  assert.equal(opinionOf(first), '1 of 3 chapters looks good');
  const all = changePart(changePart(first, 1, good), 2, good);
  assert.equal(opinionOf(all), '3 of 3 chapters look good');
  const commented = changePart(all, 1, { comment: 'Why?' });
  assert.equal(opinionOf(commented), '2 of 3 chapters look good, 1 has a comment');
  const posted = { verdict: 'comment', url: 'https://github.com/x' } as const;
  assert.equal(opinionOf(afterPosting(commented, posted)), '2 of 3 chapters look good');
});

test('clears the comments after posting, and remembers what was sent', () => {
  const asked = changePart(start, 1, { comment: 'Why?' });
  const posted = { verdict: 'approve', url: 'https://github.com/x' } as const;
  const after = afterPosting(changeReview(asked, { message: 'Hi' }), posted);
  assert.equal(after.review.message, '');
  assert.deepEqual(after.review.posted, posted);
  assert.equal(after.parts[1]?.comment, '');
  assert.equal(after.parts[1]?.isRead, true);
});
