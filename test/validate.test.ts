import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseDiff } from '../src/diff.ts';
import { checkStory } from '../src/validate.ts';
import { DIFF } from './fixture.ts';

const files = parseDiff(DIFF);
const refs = [{ file: 'src/price.ts', line: 4 }];
const base = { text: 'Anna pays a fee.', refs };
const summary = { type: 'summary', text: 'A new fee.', refs };
const guess = {
  type: 'guess',
  ...base,
  options: ['1', '2', '3'],
  answer: 1,
  why: 'The fee is 2.',
};
const decide = { type: 'decide', ...base, commentTitle: 'A fee for all' };
const end = { type: 'end', text: 'Pay once.' };

const check = (...cards: unknown[]) => checkStory({ cards, leftOut: [] }, files);

test('accepts a good story', () => {
  const { story, problems } = check(summary, guess, decide, end);
  assert.equal(story.cards.length, 4);
  assert.deepEqual(problems, []);
});

test('drops a card that points to a line outside the diff', () => {
  const made = { ...decide, refs: [{ file: 'src/price.ts', line: 99 }] };
  const { story, problems } = check(summary, made, end);
  assert.equal(story.cards.length, 2);
  assert.match(problems[0] ?? '', /Card 2 was dropped.*price\.ts:99/);
});

test('drops a card that points only to unchanged lines', () => {
  const old = { ...decide, refs: [{ file: 'src/price.ts', line: 2 }] };
  assert.match(check(summary, old, end).problems[0] ?? '', /no added line/);
});

test('keeps a change only when it has both values', () => {
  const show = { type: 'show', ...base };
  const change = { before: '10', after: '12' };
  const both = check(summary, { ...show, change }, end).story.cards[1];
  const half = check(summary, { ...show, change: { before: '10' } }, end);
  assert.deepEqual(both, { ...show, change });
  assert.deepEqual(half.story.cards[1], show);
});

test('drops a decision without a comment title', () => {
  const { commentTitle: _, ...untitled } = decide;
  assert.match(check(summary, untitled, end).problems[0] ?? '', /comment title/);
});

test('drops a guess whose answer is not an option', () => {
  assert.equal(check(summary, { ...guess, answer: 5 }, end).problems.length, 1);
});

test('refuses a story without a summary, an end, or with too many decisions', () => {
  assert.throws(() => check(guess, end), /summary/);
  assert.throws(() => check(summary, guess), /end/);
  assert.throws(
    () => check(summary, decide, decide, decide, decide, end),
    /too many/,
  );
});
