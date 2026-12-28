import { isObject, parseJson } from '../shared/json.ts';
import { run } from '../shared/run.ts';

export function primaryEmail(raw: unknown): string | null {
  const emails = Array.isArray(raw) ? raw.filter(isObject) : [];
  const email = emails.find(({ primary }) => primary === true)?.email;
  return typeof email === 'string' ? email : null;
}

export async function fetchEmail(): Promise<string | null> {
  const answer = await run('gh', ['api', 'user/emails']).catch(() => null);
  return answer === null ? null : primaryEmail(parseJson(answer, 'gh'));
}
