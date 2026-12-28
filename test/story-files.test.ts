import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseDiff } from '../src/diff/diff.ts';
import { chooseFiles } from '../src/diff/story-files.ts';
import { buildStoryInput } from '../src/tour/story-input.ts';

const added = (path: string): string => `diff --git a/${path} b/${path}
--- a/${path}
+++ b/${path}
@@ -1 +1 @@
-Open at 9
+Open at 10
`;
const DELETED = `diff --git a/src/old.ts b/src/old.ts
deleted file mode 100644
--- a/src/old.ts
+++ /dev/null
@@ -1 +0,0 @@
-const old = 1;
`;

const choose = (...diffs: readonly string[]) => {
  const { scope, files } = chooseFiles(parseDiff(diffs.join('')));
  return [scope, files.length];
};

test('makes the tour from the code when there is code', () => {
  assert.deepEqual(choose(added('src/a.ts'), added('README.md')), ['code', 1]);
});

test('makes the tour from documents and tests when there is no code', () => {
  assert.deepEqual(choose(added('README.md'), added('pnpm-lock.yaml')), ['docs', 1]);
  assert.deepEqual(choose(added('src/a.test.ts')), ['tests', 1]);
  assert.deepEqual(choose(added('README.md'), added('src/a.test.ts')), ['docs-and-tests', 2]);
});

test('says when there is no new text to read', () => {
  assert.deepEqual(choose(DELETED), ['no-text', 1]);
  assert.deepEqual(choose(added('pnpm-lock.yaml')), ['no-text', 1]);
  assert.deepEqual(choose(), ['no-text', 0]);
});

test('tells Claude if it reads code or text', () => {
  const inputOf = (path: string) => {
    const files = parseDiff(added(path));
    return buildStoryInput({ title: 'Hours', description: '' }, chooseFiles(files), files);
  };
  assert.match(inputOf('src/a.ts'), /# Changed code\n=== src\/a\.ts/);
  assert.match(inputOf('README.md'), /# Changed text\n=== README\.md\n-\|Open at 9\n1\+\|Open at 10/);
});
