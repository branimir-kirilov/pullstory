import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { request } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { SAMPLE } from './sample-tour.ts';
import type { GitHubReview, ReviewListing } from '../src/github/review.ts';
import { readPage, startServer, type TourServer } from '../src/server/server.ts';
import type { TourPayload } from '../src/tour/tour-payload.ts';
import { createBoard } from '../src/github/waiting-board.ts';

let folder: string;
let server: TourServer;
let posted: GitHubReview[] = [];

const preview = async () => {
  const { pullRequest, scope, codeLines } = SAMPLE;
  return { pullRequest, scope, codeLines };
};

const single = { waiting: null, preview, open: async () => SAMPLE };

const post = async (_payload: TourPayload, review: GitHubReview) => {
  posted = [...posted, review];
  return { url: 'https://github.com/example/library/pull/42#review' };
};

const send = (body: unknown, headers: Record<string, string> = {}) =>
  fetch(`${server.url}api/review/0`, {
    method: 'POST',
    headers: {
      origin: new URL(server.url).origin,
      'content-type': 'application/json',
      ...headers,
    },
    body: JSON.stringify(body),
  });

before(async () => {
  folder = await mkdtemp(join(tmpdir(), 'pullstory-'));
  await mkdir(join(folder, 'assets'));
  await writeFile(join(folder, 'index.html'), '<p>tour</p>');
  await writeFile(join(folder, 'assets', 'main.js'), 'run()');
  server = await startServer({ page: await readPage(folder), ...single, post });
});

after(async () => {
  await server.close();
  await rm(folder, { recursive: true });
});

function statusOf(path: string, host?: string): Promise<number | undefined> {
  const { hostname, port } = new URL(server.url);
  return new Promise((resolve, reject) => {
    request({ hostname, port, path, headers: host ? { host } : {} }, (response) => {
      response.resume();
      resolve(response.statusCode);
    })
      .on('error', reject)
      .end();
  });
}

test('serves the page, its files and the tour', async () => {
  const page = await fetch(server.url);
  assert.equal(await page.text(), '<p>tour</p>');
  assert.match(page.headers.get('content-security-policy') ?? '', /default-src 'none'/);
  const script = await fetch(`${server.url}assets/main.js`);
  assert.match(script.headers.get('content-type') ?? '', /javascript/);
  const tour = await fetch(`${server.url}api/tour/0`);
  assert.deepEqual(await tour.json(), SAMPLE);
  const early = await fetch(`${server.url}api/preview/0`);
  assert.deepEqual(await early.json(), await preview());
});

test('refuses a request without the secret', async () => {
  assert.equal(await statusOf('/'), 403);
  assert.equal(await statusOf('/api/tour/0'), 403);
});

test('refuses another host name, so that no other site can read the tour', async () => {
  const { pathname, port } = new URL(server.url);
  assert.equal(await statusOf(pathname, `evil.example:${port}`), 403);
  assert.equal(await statusOf(pathname, `localhost:${port}`), 403);
});

test('serves only the files of the page, and only for reading', async () => {
  const { pathname } = new URL(server.url);
  assert.equal(await statusOf(`${pathname}../../etc/passwd`), 404);
  assert.equal(await statusOf(`${pathname}missing.js`), 404);
  assert.equal((await fetch(server.url, { method: 'POST' })).status, 405);
});

test('uses another secret each time', async () => {
  const other = await startServer({ page: new Map(), ...single, post });
  assert.notEqual(new URL(other.url).pathname, new URL(server.url).pathname);
  assert.ok(new URL(other.url).pathname.length > 30);
  await other.close();
});

test('says what to do when the page is not built', async () => {
  await assert.rejects(readPage(join(folder, 'missing')), /npm run build/);
});

test('posts a review that the page sends', async () => {
  posted = [];
  const review = { verdict: 'comment', message: ' Nice ', comments: [{ part: 1, text: 'Why once?' }] };
  const response = await send(review);
  assert.equal(response.status, 200);
  assert.match(JSON.stringify(await response.json()), /pull\/42#review/);
  assert.deepEqual(posted, [
    {
      commit_id: SAMPLE.pullRequest.headSha,
      event: 'COMMENT',
      body: 'Nice',
      comments: [
        {
          path: 'src/loans/renew-loan.ts',
          line: 15,
          side: 'RIGHT',
          body: 'Why once?',
        },
      ],
    },
  ]);
});

test('posts nothing for another site or an unreadable review', async () => {
  posted = [];
  const good = { verdict: 'comment', message: 'Hi', comments: [] };
  const otherSite = await send(good, { origin: 'https://evil.example' });
  const asForm = await send(good, { 'content-type': 'text/plain' });
  assert.deepEqual([otherSite.status, asForm.status], [403, 403]);
  for (const bad of [
    null,
    { ...good, message: '' },
    { ...good, comments: [{ part: 9, text: 'x' }] },
    { ...good, comments: [{ part: 0, text: ' ' }] },
    { ...good, verdict: 'merge' },
    { ...good, verdict: undefined },
    { ...good, verdict: 'request-changes', message: ' ' },
  ]) {
    assert.equal((await send(bad)).status, 422);
  }
  assert.deepEqual(posted, []);
});

test('tells why GitHub refused, and can post again after it', async () => {
  let isBroken = true;
  const other = await startServer({
    page: new Map(),
    ...single,
    post: async (payload, review) => {
      if (isBroken) throw new Error('Line is not in the diff');
      return post(payload, review);
    },
  });
  const sendToOther = () =>
    fetch(`${other.url}api/review/0`, {
      method: 'POST',
      headers: {
        origin: new URL(other.url).origin,
        'content-type': 'application/json',
      },
      body: JSON.stringify({ verdict: 'comment', message: 'Hi', comments: [] }),
    });
  const refused = await sendToOther();
  assert.equal(refused.status, 422);
  assert.equal(await refused.text(), 'Line is not in the diff');
  isBroken = false;
  assert.equal((await sendToOther()).status, 200);
  await other.close();
});

test('approves without a message, and requests changes with one', async () => {
  posted = [];
  await send({ verdict: 'approve', message: '', comments: [] });
  await send({ verdict: 'request-changes', message: 'Add a test', comments: [] });
  assert.deepEqual(
    posted.map(({ event, body }) => [event, body]),
    [
      ['APPROVE', ''],
      ['REQUEST_CHANGES', 'Add a test'],
    ],
  );
});

const readListing = async (response: Response): Promise<ReviewListing> =>
  (await response.json()) as ReviewListing;

const waitingItem = (number: number) => ({
  number,
  url: `https://github.com/example/library/pull/${number}`,
  title: `Change ${number}`,
  repository: 'example/library',
  author: 'mira-example',
  authorName: 'Mira Stone',
  createdAt: '2026-01-01T00:00:00Z',
  isDraft: false,
  additions: 10,
  deletions: 2,
  changedFiles: 3,
  comments: 0,
  checks: null,
});

const waitingList = (...numbers: readonly number[]) => ({
  account: { login: 'reader-example', name: 'Rea Reader' },
  avatarUrl: null,
  pullRequests: numbers.map(waitingItem),
});

test('lists the waiting pull requests, and opens each one only on demand', async (context) => {
  let opened: number[] = [];
  let isBroken = true;
  let isOffline = true;
  const reviewed: number[] = [];
  const other = await startServer({
    page: new Map(),
    waiting: createBoard(waitingList(7, 8), async () => {
      if (isOffline) throw new Error('No network');
      return waitingList(7, 9);
    }),
    preview,
    open: async (index) => {
      opened = [...opened, index];
      if (isBroken) throw new Error('No code');
      const { pullRequest } = SAMPLE;
      return { ...SAMPLE, pullRequest: { ...pullRequest, number: 7 + index } };
    },
    post: async ({ pullRequest }, review) => {
      reviewed.push(pullRequest.number);
      return post(SAMPLE, review);
    },
  });
  context.after(() => other.close());
  const verdicts = async () => {
    const { account, pullRequests } = await readListing(
      await fetch(`${other.url}api/list`),
    );
    assert.equal(account.login, 'reader-example');
    return pullRequests.map(({ verdict }) => verdict);
  };
  assert.deepEqual(await verdicts(), [null, null]);
  assert.equal((await fetch(`${other.url}api/preview/1`)).status, 200);
  assert.equal((await fetch(`${other.url}api/preview/2`)).status, 404);
  assert.deepEqual(opened, []);

  assert.equal((await fetch(`${other.url}api/tour/1`)).status, 422);
  isBroken = false;
  await Promise.all([1, 1].map((index) => fetch(`${other.url}api/tour/${index}`)));
  assert.deepEqual(opened, [1, 1]);
  assert.equal((await fetch(`${other.url}api/tour/2`)).status, 404);

  const response = await fetch(`${other.url}api/review/1`, {
    method: 'POST',
    headers: { origin: new URL(other.url).origin, 'content-type': 'application/json' },
    body: JSON.stringify({ verdict: 'approve', message: '', comments: [] }),
  });
  assert.equal(response.status, 200);
  assert.deepEqual(reviewed, [8]);
  assert.deepEqual(await verdicts(), [null, 'approve']);

  const refresh = () => fetch(`${other.url}api/refresh`);
  const offline = await refresh();
  assert.deepEqual([offline.status, await offline.text()], [502, 'No network']);
  isOffline = false;
  const { pullRequests } = await readListing(await refresh());
  assert.deepEqual(pullRequests.map(({ number }) => number), [7, 9, 8]);
  assert.equal((await fetch(`${other.url}api/tour/${pullRequests[1]?.id}`)).status, 200);
});

test('has no list for a single pull request', async () => {
  assert.equal(await (await fetch(`${server.url}api/list`)).json(), null);
});
