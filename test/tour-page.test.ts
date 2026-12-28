import assert from 'node:assert/strict';
import { test } from 'node:test';
import { unseenFiles, whatIsMissing, whyOnlyComment } from '../page/verdicts.ts';
import { reviewRequest } from '../page/post-review.ts';
import { SAMPLE, SAMPLE_CHECKED } from '../page/sample-tour.ts';
import {
  afterPosting,
  canGoOn,
  changePart,
  changeReview,
  hidesNow,
  nextOpenStep,
  startState,
  stepsOf,
} from '../page/tour-state.ts';

const { parts } = SAMPLE;
const steps = stepsOf(parts);
const start = startState(parts);

test('has a sample that passes the checks', () => {
  assert.deepEqual(SAMPLE_CHECKED.problems, []);
  assert.deepEqual(SAMPLE.uncovered, [{ path: 'src/reports/monthly.ts', added: 1 }]);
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
  assert.equal(canGoOn(part, changePart(start, 0, { question: 'Why?' })), true);
  assert.equal(canGoOn(part, changePart(start, 0, { question: '  ' })), false);
  assert.equal(canGoOn(check, start), false);
  assert.equal(canGoOn(check, changePart(start, 1, { pick: 0 })), true);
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

test('never hides two parts in a row, or one that has a check', () => {
  const [plain, checked] = parts;
  assert.ok(plain && checked);
  assert.deepEqual(hidesNow([plain, plain, plain, checked, plain]), [
    true,
    false,
    true,
    false,
    true,
  ]);
});

test('sends the questions with their part, and the message', () => {
  const asked = changePart(start, 1, { question: ' Why once? ' });
  const state = changeReview(asked, { message: ' Hi ' });
  assert.deepEqual(reviewRequest(state, 'comment'), {
    verdict: 'comment',
    message: 'Hi',
    questions: [{ part: 1, text: 'Why once?' }],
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

test('needs a reason to request changes, and none to approve', () => {
  const empty = { message: '', questions: [] };
  assert.equal(whatIsMissing({ verdict: 'approve', ...empty }), null);
  assert.ok(whatIsMissing({ verdict: 'request-changes', ...empty }));
  assert.ok(whatIsMissing({ verdict: 'comment', ...empty }));
});

test('counts the files that the tour did not show', () => {
  assert.equal(unseenFiles(SAMPLE), 21);
});

test('clears the questions after posting, and remembers what was sent', () => {
  const asked = changePart(start, 1, { question: 'Why?' });
  const posted = { verdict: 'approve', url: 'https://github.com/x' } as const;
  const after = afterPosting(changeReview(asked, { message: 'Hi' }), posted);
  assert.equal(after.review.message, '');
  assert.deepEqual(after.review.posted, posted);
  assert.equal(after.parts[1]?.question, '');
  assert.equal(after.parts[1]?.isRead, true);
});
