import assert from 'node:assert/strict';
import { test } from 'node:test';
import { nextWaiting, withLatest, withVerdict } from '../page/list/review-queue.ts';
import type { ReviewListing } from '../src/github/review.ts';
import { toWaitingList } from '../src/github/waiting.ts';
import { createBoard } from '../src/github/waiting-board.ts';

const raw = (number: number, state: string | null = null) => ({
  number,
  url: `https://github.com/example/library/pull/${number}`,
  title: 'Renew a loan',
  repository: { nameWithOwner: 'example/library' },
  author: number === 3 ? null : { login: 'mira-example', ...(number === 1 && { name: 'Mira Stone' }) },
  createdAt: '2026-01-01T00:00:00Z',
  isDraft: false,
  additions: 12,
  deletions: 3,
  changedFiles: 5,
  totalCommentsCount: 4,
  commits: { nodes: [{ commit: { statusCheckRollup: state && { state } } }] },
});

const answerOf = (...nodes: readonly unknown[]) => ({
  data: { viewer: { login: 'reader-example', name: '', avatarUrl: 'https://avatars.example.com/u/1' }, search: { nodes } },
});

const { account, avatarUrl, pullRequests } = toWaitingList(
  answerOf(raw(1), raw(2, 'FAILURE'), raw(3, 'SUCCESS')),
);
const queue = pullRequests.map((item, id) => ({ ...item, id, verdict: null }));

test('reads the list from GitHub', () => {
  assert.deepEqual(account, { login: 'reader-example', name: 'reader-example' });
  assert.equal(avatarUrl, 'https://avatars.example.com/u/1');
  const [first] = queue;
  assert.equal(first?.repository, 'example/library');
  assert.deepEqual([first?.additions, first?.deletions, first?.changedFiles, first?.comments], [12, 3, 5, 4]);
  assert.deepEqual(queue.map(({ checks }) => checks), [null, 'failed', 'passed']);
  assert.deepEqual(queue.map(({ author }) => author), ['mira-example', 'mira-example', 'ghost']);
  assert.deepEqual(queue.map(({ authorName }) => authorName), ['Mira Stone', 'mira-example', 'ghost']);
  assert.throws(() => toWaitingList({}), /which account/);
  const mixed = toWaitingList(answerOf(null, raw(1), { number: 2 }));
  assert.deepEqual([mixed.pullRequests.length, mixed.unreadable], [1, 2]);
});

test('goes to the next one that waits, then back to the skipped ones', () => {
  const second = withVerdict(queue, 1, 'approve');
  assert.equal(nextWaiting(second, 1), 2);
  const third = withVerdict(second, 2, 'comment');
  assert.equal(nextWaiting(third, 2), 0);
  assert.equal(nextWaiting(withVerdict(third, 0, 'request-changes'), 0), null);
});

test('keeps the rows that did not change after a refresh', () => {
  const [first, second, third] = structuredClone(queue);
  assert.ok(first && second && third);
  const latest = withLatest(queue, [third, { ...first, comments: 9 }]);
  assert.equal(latest.length, 2);
  assert.equal(latest[0], queue[2]);
  assert.notEqual(latest[1], queue[0]);
  assert.equal(latest[1]?.comments, 9);
});

const boardOf = (...answers: readonly (readonly number[])[]) => {
  const lists = answers.map((numbers) =>
    toWaitingList(answerOf(...numbers.map((number) => raw(number)))),
  );
  const [first] = lists;
  assert.ok(first);
  let at = 0;
  return createBoard(first, async () => lists[(at += 1)] ?? first);
};

const seen = ({ pullRequests: items }: ReviewListing) =>
  items.map(({ id, number }) => [id, number]);

test('keeps the place of each pull request when the list changes', async () => {
  const board = boardOf([5, 6], [4, 6], [4, 5, 6]);
  assert.deepEqual(seen(board.list()), [[0, 5], [1, 6]]);
  assert.deepEqual(seen(await board.refresh()), [[2, 4], [1, 6]]);
  assert.deepEqual(seen(await board.refresh()), [[2, 4], [0, 5], [1, 6]]);
});

test('never gives two pull requests the same number', async () => {
  const board = boardOf([5, 6], [6, 4], [3, 6, 4, 5]);
  await board.refresh();
  const { pullRequests: items } = await board.refresh();
  assert.equal(new Set(items.map(({ id }) => id)).size, 4);
});

test('starts again when a review is requested a second time', async () => {
  const board = boardOf([5], [], [5]);
  board.remember(0, 'request-changes');
  const [reviewed] = (await board.refresh()).pullRequests;
  assert.equal(reviewed?.verdict, 'request-changes');
  const again = await board.refresh();
  assert.deepEqual(again.pullRequests.map(({ id, verdict }) => [id, verdict]), [
    [1, null],
    [0, 'request-changes'],
  ]);
});

test('stops the refresh when another account is active', async () => {
  const first = toWaitingList(answerOf(raw(1)));
  const other = { ...first, account: { login: 'other-example', name: 'Other' } };
  const board = createBoard(first, async () => other);
  await assert.rejects(board.refresh(), /other-example now/);
  assert.equal(board.list().pullRequests.length, 1);
});
