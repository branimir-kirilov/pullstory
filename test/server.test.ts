import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { request } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { SAMPLE } from '../page/sample-tour.ts';
import { readPage, startServer, type TourServer } from '../src/server.ts';

let folder: string;
let server: TourServer;

before(async () => {
  folder = await mkdtemp(join(tmpdir(), 'pullstory-'));
  await mkdir(join(folder, 'assets'));
  await writeFile(join(folder, 'index.html'), '<p>tour</p>');
  await writeFile(join(folder, 'assets', 'main.js'), 'run()');
  server = await startServer(await readPage(folder), SAMPLE);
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
  const tour = await fetch(`${server.url}api/tour`);
  assert.deepEqual(await tour.json(), SAMPLE);
});

test('refuses a request without the secret', async () => {
  assert.equal(await statusOf('/'), 403);
  assert.equal(await statusOf('/api/tour'), 403);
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
  const other = await startServer(new Map(), SAMPLE);
  assert.notEqual(new URL(other.url).pathname, new URL(server.url).pathname);
  assert.ok(new URL(other.url).pathname.length > 30);
  await other.close();
});

test('says what to do when the page is not built', async () => {
  await assert.rejects(readPage(join(folder, 'missing')), /npm run build/);
});
