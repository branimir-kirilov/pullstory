import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createDemo, demoPulls } from '../src/demo/demo.ts';

test('has a demo that passes the checks', () => {
  const pulls = demoPulls();
  assert.deepEqual(
    pulls.flatMap(({ checked }) => checked.problems),
    [],
  );
  assert.deepEqual(
    pulls.map(({ payload }) => payload.scope),
    ['code', 'docs', 'no-text', 'code', 'code'],
  );
  assert.deepEqual(pulls[0]?.payload.uncovered.map(({ path }) => path), [
    'src/reports/monthly.ts',
  ]);
});

test('plays a whole review in the demo', async () => {
  const { waiting, preview, open, post } = createDemo(1000);
  const [first] = waiting.list().pullRequests;
  assert.ok(first);
  const { codeLines } = await preview(first.id);
  assert.ok(codeLines < first.additions / 10);
  const payload = await open(first.id);
  assert.equal(payload.parts.length, 5);
  const review = { commit_id: '', event: 'APPROVE' as const, body: '', comments: [] };
  assert.match((await post(payload, review)).url, /example\/library/);
  waiting.remember(first.id, 'approve');
  const { pullRequests } = await waiting.refresh();
  assert.equal(pullRequests.length, 5);
  assert.equal(pullRequests[0]?.verdict, 'approve');
});
