import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { parseJson } from '../shared/json.ts';

const isMissing = (error: unknown): boolean =>
  error instanceof Error && 'code' in error && error.code === 'ENOENT';

export function cachePath(...parts: readonly string[]): string {
  const root = process.env.XDG_CACHE_HOME || join(homedir(), '.cache');
  const key = createHash('sha256').update(JSON.stringify(parts)).digest('hex');
  return join(root, 'pullstory', `${key.slice(0, 32)}.json`);
}

export async function readCache(path: string): Promise<unknown> {
  try {
    return parseJson(await readFile(path, 'utf8'), 'The saved story');
  } catch (error) {
    if (isMissing(error)) return null;
    throw error;
  }
}

export async function writeCache(path: string, value: unknown): Promise<void> {
  await mkdir(dirname(path), { recursive: true, mode: 0o700 });
  await writeFile(path, JSON.stringify(value, null, 2), { mode: 0o600 });
}
