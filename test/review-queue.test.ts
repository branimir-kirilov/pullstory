import assert from 'node:assert/strict';
import { test } from 'node:test';
import { nextWaiting, withVerdict } from '../page/review-queue.ts';
import { toWaitingList } from '../src/waiting.ts';

const raw = (number: number, state: string | null = null) => ({
  number,
  url: `https://github.com/example/library/pull/${number}`,
  title: 'Renew a loan',
  repository: { nameWithOwner: 'example/library' },
  author: number === 3 ? null : { login: 'mira-example' },
  createdAt: '2026-01-01T00:00:00Z',
  isDraft: false,
  additions: 12,
  deletions: 3,
  totalCommentsCount: 4,
  commits: { nodes: [{ commit: { statusCheckRollup: state && { state } } }] },
});

const answerOf = (...nodes: readonly unknown[]) => ({
  data: { viewer: { login: 'reader-example', name: '' }, search: { nodes } },
});

const { account, pullRequests } = toWaitingList(
  answerOf(raw(1), raw(2, 'FAILURE'), raw(3, 'SUCCESS')),
);
const queue = pullRequests.map((item) => ({ ...item, verdict: null }));

test('reads the list from GitHub', () => {
  assert.deepEqual(account, { login: 'reader-example', name: 'reader-example' });
  const [first] = queue;
  assert.equal(first?.repository, 'example/library');
  assert.deepEqual([first?.additions, first?.deletions, first?.comments], [12, 3, 4]);
  assert.deepEqual(queue.map(({ checks }) => checks), [null, 'failed', 'passed']);
  assert.deepEqual(queue.map(({ author }) => author), ['mira-example', 'mira-example', 'ghost']);
  assert.throws(() => toWaitingList({}), /which account/);
  assert.throws(() => toWaitingList(answerOf({ number: 1 })), /not readable/);
});

test('goes to the next one that waits, then back to the skipped ones', () => {
  const second = withVerdict(queue, 1, 'approve');
  assert.equal(nextWaiting(second, 1), 2);
  const third = withVerdict(second, 2, 'comment');
  assert.equal(nextWaiting(third, 2), 0);
  assert.equal(nextWaiting(withVerdict(third, 0, 'request-changes'), 0), null);
});
