import assert from 'node:assert/strict';
import { afterEach, mock, test } from 'node:test';
import { fetchAvatar } from '../src/github/avatar.ts';
import { primaryEmail } from '../src/github/email.ts';

const URL = 'https://avatars.example.com/u/1';

const answerWith = (body: string, type: string, status = 200) =>
  mock.method(globalThis, 'fetch', async () =>
    new Response(body, { status, headers: { 'content-type': type } }),
  );

afterEach(() => mock.restoreAll());

test('gets the avatar', async () => {
  answerWith('picture', 'image/png');
  const avatar = await fetchAvatar(URL);
  assert.equal(avatar?.type, 'image/png');
  assert.equal(avatar?.body.toString(), 'picture');
});

test('goes on without an avatar when it is missing or not a plain picture', async () => {
  assert.equal(await fetchAvatar(null), null);
  assert.equal(await fetchAvatar('http://avatars.example.com/u/1'), null);
  for (const [type, status] of [['text/html', 200], ['image/svg+xml', 200], ['image/png', 404]] as const) {
    mock.restoreAll();
    answerWith('x', type, status);
    assert.equal(await fetchAvatar(URL), null);
  }
});

test('finds the primary email, and goes on without one', () => {
  const emails = [
    { email: 'old@example.com', primary: false },
    { email: 'reader@example.com', primary: true },
  ];
  assert.equal(primaryEmail(emails), 'reader@example.com');
  assert.equal(primaryEmail([]), null);
  assert.equal(primaryEmail({ message: 'Not Found' }), null);
});
