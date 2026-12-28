import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readClaudeAnswer } from '../src/claude/claude.ts';
import { reviewEndpoint, toGhArgument, toPullRequest, whyNotCurrent } from '../src/github/github.ts';

test('accepts numbers and links', () => {
  assert.equal(toGhArgument('12'), '12');
  assert.equal(toGhArgument('#12'), '12');
  assert.equal(
    toGhArgument('https://github.com/a/b/pull/12/files?w=1'),
    'https://github.com/a/b/pull/12',
  );
});

test('finds where a review goes', () => {
  assert.deepEqual(reviewEndpoint({ url: 'https://git.example.com/a/b.c/pull/12' }), {
    host: 'git.example.com',
    path: 'repos/a/b.c/pulls/12/reviews',
  });
});

test('finds out that the pull request is no longer what the tour shows', () => {
  assert.equal(whyNotCurrent({ headSha: 'a', state: 'OPEN' }, 'a'), null);
  assert.match(whyNotCurrent({ headSha: 'b', state: 'OPEN' }, 'a') ?? '', /new commits/);
  assert.match(whyNotCurrent({ headSha: 'a', state: 'MERGED' }, 'a') ?? '', /merged now/);
});

test('refuses anything else', () => {
  for (const value of ['--web', 'main', 'http://github.com/a/b/pull/1', '']) {
    assert.throws(() => toGhArgument(value), /not a pull request/);
  }
});

test('uses the login when the author has no name', () => {
  const { author } = toPullRequest({ author: { login: 'anna', name: '' } });
  assert.equal(author.name, 'anna');
});

test('sums up the checks of a pull request', () => {
  const checksOf = (...statusCheckRollup: readonly unknown[]) =>
    toPullRequest({ author: { login: 'anna' }, statusCheckRollup }).checks;
  const passed = { status: 'COMPLETED', conclusion: 'SUCCESS' };
  const running = { status: 'IN_PROGRESS', conclusion: '' };
  assert.equal(checksOf(), null);
  assert.equal(checksOf(passed, { state: 'SUCCESS' }), 'passed');
  assert.equal(checksOf(passed, running), 'running');
  assert.equal(checksOf(passed, { state: 'PENDING' }), 'running');
  assert.equal(checksOf(running, { status: 'COMPLETED', conclusion: 'TIMED_OUT' }), 'failed');
});

test('reads the answer and the model, and counts all input tokens', () => {
  const { answer, models, usage } = readClaudeAnswer(
    JSON.stringify({
      type: 'result',
      structured_output: { cards: [] },
      usage: { input_tokens: 2, cache_creation_input_tokens: 5, output_tokens: 3 },
      modelUsage: { 'claude-example-1': { inputTokens: 7 } },
    }),
  );
  assert.deepEqual(answer, { cards: [] });
  assert.deepEqual(models, ['claude-example-1']);
  assert.deepEqual(usage, { inputTokens: 7, outputTokens: 3 });
});

test('passes on what went wrong in Claude Code', () => {
  assert.throws(
    () =>
      readClaudeAnswer(
        JSON.stringify({ type: 'result', is_error: true, result: 'Limit reached' }),
      ),
    /Limit reached/,
  );
});
