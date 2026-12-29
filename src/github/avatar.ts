import { reasonOf } from '../shared/reason.ts';
import { say } from '../shared/say.ts';
import type { PageFile } from '../server/server.ts';

export const AVATAR = 'avatar';

const TYPE = /^image\/(png|jpeg|gif|webp)$/;
const MAX_BYTES = 1_000_000;
const TIMEOUT = 4000;

export async function fetchAvatar(url: string | null): Promise<PageFile | null> {
  if (!url?.startsWith('https://')) return null;
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT) });
    const type = response.headers.get('content-type') ?? '';
    if (!response.ok || !TYPE.test(type)) throw new Error('GitHub sent no picture');
    const body = Buffer.from(await response.arrayBuffer());
    if (body.length > MAX_BYTES) throw new Error('the picture is too big');
    return { body, type };
  } catch (error) {
    say(`Your avatar is not shown: ${reasonOf(error)}.`);
    return null;
  }
}
