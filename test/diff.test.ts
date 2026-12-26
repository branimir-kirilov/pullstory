import assert from 'node:assert/strict';
import { test } from 'node:test';
import { classify } from '../src/classify.ts';
import { countAdded, parseDiff } from '../src/diff.ts';
import { buildStoryInput } from '../src/story-input.ts';
import { DIFF } from './fixture.ts';

test('reads files, hunks and new line numbers', () => {
  const files = parseDiff(DIFF);
  assert.deepEqual(
    files.map(({ path }) => path),
    ['src/price.ts', 'src/price.spec.ts', 'new.ts'],
  );
  const added = files[0]?.hunks
    .flat()
    .filter(({ kind }) => kind === 'added')
    .map(({ newLine }) => newLine);
  assert.deepEqual(added, [3, 4, 11, 12]);
  assert.deepEqual(files.map(countAdded), [4, 1, 0]);
});

test('keeps a removed line that looks like a file header', () => {
  const removed = parseDiff(DIFF)[0]?.hunks[0]?.filter(
    ({ kind }) => kind === 'removed',
  );
  assert.deepEqual(
    removed?.map(({ text }) => text),
    ['-- old note', '  return total;'],
  );
});

test('tells code from tests, docs and generated files', () => {
  assert.equal(classify('src/orders/orders.service.ts'), 'code');
  assert.equal(classify('src/latest/contest.ts'), 'code');
  assert.equal(classify('test/orders/harness.ts'), 'tests');
  assert.equal(classify('src/a.e2e-spec.ts'), 'tests');
  assert.equal(classify('pkg/a_test.go'), 'tests');
  assert.equal(classify('CLAUDE.md'), 'docs');
  assert.equal(classify('pnpm-lock.yaml'), 'generated');
});

test('sends code with line numbers and only the names of tests', () => {
  const input = buildStoryInput({ title: 'T', description: 'D' }, parseDiff(DIFF));
  assert.match(input, /^4\+\|  return round\(total \+ fee\);$/m);
  assert.match(input, /^-\|  return total;$/m);
  assert.match(input, /^src\/price\.spec\.ts$/m);
  assert.doesNotMatch(input, /import \{ round \}|test\('price'/);
});

test('refuses a pull request without code', () => {
  const docs = parseDiff(DIFF.replaceAll('src/price.ts', 'a.md')).slice(0, 2);
  assert.throws(
    () => buildStoryInput({ title: 'T', description: '' }, docs),
    /no code/,
  );
});
