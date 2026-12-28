import { randomBytes } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { extname, join, relative, sep } from 'node:path';
import type { TourPayload } from './tour-payload.ts';

export interface PageFile {
  body: Buffer;
  type: string;
}

export type Page = ReadonlyMap<string, PageFile>;

export interface TourServer {
  url: string;
  close: () => Promise<void>;
}

const HOST = '127.0.0.1';
const JSON_TYPE = 'application/json; charset=utf-8';

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
};

const HEADERS = {
  'Cache-Control': 'no-store',
  'Content-Security-Policy': [
    "default-src 'none'",
    "script-src 'self'",
    "style-src 'self'",
    "style-src-attr 'unsafe-inline'",
    "connect-src 'self'",
    "base-uri 'none'",
    "form-action 'none'",
    "frame-ancestors 'none'",
  ].join('; '),
  'Cross-Origin-Resource-Policy': 'same-origin',
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
};

export async function readPage(folder: string): Promise<Page> {
  const entries = await readdir(folder, {
    recursive: true,
    withFileTypes: true,
  }).catch((error: unknown) => {
    throw new Error('The page is not built. Run "npm run build" first.', {
      cause: error,
    });
  });
  const files = entries.filter((entry) => entry.isFile());
  return new Map(
    await Promise.all(
      files.map(async ({ parentPath, name }) => {
        const path = join(parentPath, name);
        const file: PageFile = {
          body: await readFile(path),
          type: TYPES[extname(name)] ?? 'application/octet-stream',
        };
        return [relative(folder, path).split(sep).join('/'), file] as const;
      }),
    ),
  );
}

function answer(
  response: ServerResponse,
  status: number,
  { body, type }: PageFile,
): void {
  response.writeHead(status, { ...HEADERS, 'Content-Type': type });
  response.end(body);
}

const refuse = (response: ServerResponse, status: number, reason: string): void =>
  answer(response, status, {
    body: Buffer.from(reason),
    type: 'text/plain; charset=utf-8',
  });

export async function startServer(
  page: Page,
  payload: TourPayload,
): Promise<TourServer> {
  const root = `/${randomBytes(24).toString('base64url')}/`;
  const files: Page = new Map([
    ...page,
    ['api/tour', { body: Buffer.from(JSON.stringify(payload)), type: JSON_TYPE }],
  ]);
  let address = '';

  const server = createServer((request: IncomingMessage, response) => {
    const [path = ''] = (request.url ?? '').split('?');
    if (request.headers.host !== address || !path.startsWith(root)) {
      return refuse(response, 403, 'Open the address that pullstory printed.');
    }
    if (request.method !== 'GET') return refuse(response, 405, 'Not allowed.');
    const file = files.get(path.slice(root.length) || 'index.html');
    return file ? answer(response, 200, file) : refuse(response, 404, 'Not found.');
  });

  await new Promise<void>((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, HOST, resolve);
  });
  const bound = server.address();
  if (!bound || typeof bound === 'string') throw new Error('The server has no port.');
  address = `${HOST}:${bound.port}`;

  return {
    url: `http://${address}${root}`,
    close: () =>
      new Promise((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
        server.closeAllConnections();
      }),
  };
}
