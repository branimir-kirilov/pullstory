import { randomBytes } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import {
  createServer,
  type IncomingMessage,
  type Server,
  type ServerResponse,
} from 'node:http';
import { extname, join, relative, sep } from 'node:path';
import { parseJson } from './json.ts';
import { readBody } from './read-body.ts';
import {
  readReviewRequest,
  toGitHubReview,
  type GitHubReview,
  type PostedReview,
} from './review.ts';
import type { TourPayload } from './tour-payload.ts';

export interface PageFile {
  body: Buffer;
  type: string;
}

export type Page = ReadonlyMap<string, PageFile>;

export interface TourServerOptions {
  page: Page;
  payload: TourPayload;
  post: (review: GitHubReview) => Promise<PostedReview>;
}

type Route = (request: IncomingMessage, response: ServerResponse) => Promise<void>;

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

const answerJson = (response: ServerResponse, value: unknown): void =>
  answer(response, 200, {
    body: Buffer.from(JSON.stringify(value)),
    type: JSON_TYPE,
  });

function createReviewRoute({ payload, post }: TourServerOptions): Route {
  let isPosting = false;
  return async (request, response) => {
    if (isPosting) return refuse(response, 409, 'The review is already on its way.');
    isPosting = true;
    try {
      const raw = parseJson(await readBody(request), 'The page');
      const review = toGitHubReview(payload, readReviewRequest(raw, payload));
      answerJson(response, await post(review));
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      refuse(response, 422, reason);
    } finally {
      isPosting = false;
    }
  };
}

function listen(server: Server): Promise<string> {
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, HOST, () => {
      const bound = server.address();
      if (!bound || typeof bound === 'string') {
        return reject(new Error('The server has no port.'));
      }
      resolve(`${HOST}:${bound.port}`);
    });
  });
}

const comesFromPage = (
  { headers }: IncomingMessage,
  address: string,
): boolean =>
  headers.origin === `http://${address}` &&
  headers['content-type'] === 'application/json';

export async function startServer(
  options: TourServerOptions,
): Promise<TourServer> {
  const { page, payload } = options;
  const root = `/${randomBytes(24).toString('base64url')}/`;
  const postRoute = createReviewRoute(options);
  let address = '';

  const server = createServer((request, response) => {
    const [path = ''] = (request.url ?? '').split('?');
    if (request.headers.host !== address || !path.startsWith(root)) {
      return refuse(response, 403, 'Open the address that pullstory printed.');
    }
    const name = path.slice(root.length) || 'index.html';
    if (request.method === 'POST' && name === 'api/review') {
      if (comesFromPage(request, address)) return void postRoute(request, response);
      return refuse(response, 403, 'Only the page can post a review.');
    }
    if (request.method !== 'GET') return refuse(response, 405, 'Not allowed.');
    if (name === 'api/tour') return answerJson(response, payload);
    const file = page.get(name);
    return file ? answer(response, 200, file) : refuse(response, 404, 'Not found.');
  });
  address = await listen(server);

  return {
    url: `http://${address}${root}`,
    close: () =>
      new Promise((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
        server.closeAllConnections();
      }),
  };
}
