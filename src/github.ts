import { isObject, parseJson } from './json.ts';
import { run } from './run.ts';
import type { PullRequest } from './types.ts';

const FIELDS = [
  'number',
  'url',
  'title',
  'body',
  'author',
  'createdAt',
  'state',
  'headRefOid',
  'additions',
  'deletions',
  'changedFiles',
].join(',');

const NUMBER = /^#?(\d+)$/;
const LINK = /^https:\/\/([\w.-]+)\/([\w.-]+)\/([\w.-]+)\/pull\/(\d+)(?:[/?#].*)?$/;

export function toGhArgument(reference: string): string {
  const number = NUMBER.exec(reference)?.[1];
  if (number) return number;
  const link = LINK.exec(reference);
  if (link) {
    const [, host, owner, repo, id] = link;
    return `https://${host}/${owner}/${repo}/pull/${id}`;
  }
  throw new Error(`"${reference}" is not a pull request number or link.`);
}

export function toPullRequest(raw: unknown): PullRequest {
  if (!isObject(raw) || !isObject(raw.author)) {
    throw new Error('GitHub answered without the pull request details.');
  }
  const login = String(raw.author.login);
  return {
    number: Number(raw.number),
    url: String(raw.url),
    title: String(raw.title),
    description: String(raw.body ?? ''),
    author: { login, name: String(raw.author.name || login) },
    createdAt: String(raw.createdAt),
    state: String(raw.state),
    headSha: String(raw.headRefOid),
    additions: Number(raw.additions),
    deletions: Number(raw.deletions),
    changedFiles: Number(raw.changedFiles),
  };
}

export async function fetchPullRequest(argument: string): Promise<PullRequest> {
  const answer = await run('gh', ['pr', 'view', argument, '--json', FIELDS]);
  return toPullRequest(parseJson(answer, 'gh'));
}

export function fetchDiff(argument: string): Promise<string> {
  return run('gh', ['pr', 'diff', argument, '--color', 'never']);
}
