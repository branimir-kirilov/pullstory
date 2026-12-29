import assert from 'node:assert/strict';
import { test } from 'node:test';
import { blocksIn } from '../src/tour/blocks.ts';
import { checkTour } from '../src/tour/check-tour.ts';
import { isChoosable } from '../src/diff/choosable.ts';
import { parseDiff } from '../src/diff/diff.ts';
import { DIFF } from './fixture.ts';

const files = parseDiff(DIFF);
const file = 'src/price.ts';
const keyCode = { file, lines: { from: 2, to: 4 } };
const part = { title: 'A fee is added', now: 'Two is added.', keyCode, code: [] };
const quiz = {
  kind: 'quiz',
  question: 'What does 10 cost?',
  options: ['10', '12', '20'],
  answer: 1,
  why: 'The fee is 2.',
};
const findLine = {
  kind: 'find-line',
  question: 'Which line sets the amount?',
  code: keyCode,
  answer: 3,
  why: 'It holds the 2.',
};

const check = (...parts: unknown[]) =>
  checkTour({ title: 'Fee', summary: 'A fee.', parts, tryByHand: 'Pay.' }, files);

test('accepts a good tour and lists the files it leaves out', () => {
  const { tour, uncovered, problems } = check(
    { ...part, check: quiz },
    { ...part, code: [{ file: 'new.ts' }], check: findLine },
  );
  assert.deepEqual(tour.parts[0]?.check, quiz);
  assert.deepEqual(tour.parts[1]?.check, findLine);
  assert.deepEqual(uncovered, [
    { path: 'src/price.ts', changed: 7, unseen: 3 },
    { path: 'src/price.spec.ts', changed: 1, unseen: 1 },
  ]);
  assert.deepEqual(problems, []);
});

test('drops a part whose key code cannot be shown', () => {
  const cases = [
    [{ from: 90, to: 92 }, /not in the diff/],
    [{ from: 4, to: 2 }, /no lines/],
    [{ from: 1, to: 2 }, /no changed line/],
  ] as const;
  for (const [lines, reason] of cases) {
    const { tour, problems } = check(part, { ...part, keyCode: { file, lines } });
    assert.equal(tour.parts.length, 1);
    assert.match(problems[0] ?? '', /^Chapter 2 was dropped/);
    assert.match(problems[0] ?? '', reason);
  }
});

test('shows a range that crosses a gap as two blocks', () => {
  const [price] = files;
  assert.ok(price);
  const blocks = blocksIn(price, { from: 4, to: 11 });
  assert.deepEqual(
    blocks.map((block) => block.map(({ newLine }) => newLine)),
    [[4, 5], [11]],
  );
});

test('keeps the part when only its check or extra code is wrong', () => {
  const { tour, problems } = check({
    ...part,
    code: [{ file: 'made-up.ts' }, { file: 'new.ts' }],
    check: { ...findLine, answer: 2 },
  });
  assert.deepEqual(tour.parts[0], { ...part, code: [{ file: 'new.ts' }] });
  assert.equal(problems.length, 2);
  assert.match(problems[0] ?? '', /made-up\.ts/);
  assert.match(problems[1] ?? '', /not an added line/);
});

test('drops a find-the-line check with fewer than three lines to choose', () => {
  const code = { file, lines: { from: 3, to: 5 } };
  const { tour, problems } = check({ ...part, check: { ...findLine, code } });
  assert.equal(tour.parts[0]?.check, undefined);
  assert.match(problems[0] ?? '', /too few lines/);
});

test('lets the reader choose old and new code, but no comments or brackets', () => {
  const canChoose = (text: string, newLine: number | null = 1) =>
    isChoosable({ kind: 'context', text, newLine });
  for (const text of ["@OnEvent('paid')", '  return total;', '#count = 0;', '*ngIf']) {
    assert.equal(canChoose(text), true, text);
  }
  for (const text of ['', '  });', '// why', ' * why', '/** why */', '# why']) {
    assert.equal(canChoose(text), false, text);
  }
  assert.equal(canChoose('return total;', null), false);
});

test('drops a quiz without a usable answer', () => {
  for (const wrong of [{ answer: 3 }, { options: ['10', '10', '20'] }]) {
    const { tour } = check({ ...part, check: { ...quiz, ...wrong } });
    assert.equal(tour.parts[0]?.check, undefined);
  }
});

test('refuses a tour without parts or texts', () => {
  assert.throws(() => check(), /no usable chapter/);
  assert.throws(() => checkTour({ parts: [part] }, files), /"title" is missing/);
  assert.throws(() => checkTour(null, files), /no tour/);
});
