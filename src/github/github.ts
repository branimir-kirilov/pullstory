import { isObject, parseJson, textOf } from '../shared/json.ts';
import type { GitHubReview, PostedReview } from './review.ts';
import { run } from '../shared/run.ts';
import type { CheckResult, PullRequest } from '../shared/types.ts';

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
  'statusCheckRollup',
].join(',');

const HTML_COMMENT = /<!--[\s\S]*?-->/g;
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

const GOOD = ['SUCCESS', 'NEUTRAL', 'SKIPPED'];
const RUNNING = ['', 'PENDING', 'EXPECTED'];

const resultOf = (raw: unknown): string =>
  isObject(raw) ? textOf(raw.conclusion, textOf(raw.state)) : '';

function toChecks(raw: unknown): CheckResult | null {
  const results = Array.isArray(raw) ? raw.map(resultOf) : [];
  if (results.length === 0) return null;
  const isBad = (result: string): boolean =>
    !GOOD.includes(result) && !RUNNING.includes(result);
  if (results.some(isBad)) return 'failed';
  return results.some((result) => RUNNING.includes(result)) ? 'running' : 'passed';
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
    description: textOf(raw.body).replace(HTML_COMMENT, '').trim(),
    author: { login, name: textOf(raw.author.name, login) },
    createdAt: String(raw.createdAt),
    state: String(raw.state),
    headSha: String(raw.headRefOid),
    checks: toChecks(raw.statusCheckRollup),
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

export async function fetchLogin({ url }: Pick<PullRequest, 'url'>): Promise<string> {
  const { host } = new URL(url);
  const answer = await run('gh', ['api', '--hostname', host, 'user']);
  const user = parseJson(answer, 'gh');
  if (!isObject(user) || typeof user.login !== 'string') {
    throw new Error('GitHub did not say which account you use.');
  }
  return user.login;
}

export function reviewEndpoint({ url }: Pick<PullRequest, 'url'>): {
  host: string;
  path: string;
} {
  const link = LINK.exec(url);
  if (!link) throw new Error(`"${url}" is not a pull request link.`);
  const [, host = '', owner, repo, id] = link;
  return { host, path: `repos/${owner}/${repo}/pulls/${id}/reviews` };
}

export function whyNotCurrent(
  { headSha, state }: Pick<PullRequest, 'headSha' | 'state'>,
  seenSha: string,
): string | null {
  if (state !== 'OPEN') return `The pull request is ${state.toLowerCase()} now.`;
  return headSha === seenSha
    ? null
    : 'The pull request has new commits that this tour does not show. Run pullstory again.';
}

export async function postReview(
  pullRequest: Pick<PullRequest, 'url'>,
  review: GitHubReview,
): Promise<PostedReview> {
  if (review.event !== 'COMMENT') {
    const current = await fetchPullRequest(pullRequest.url);
    const problem = whyNotCurrent(current, review.commit_id);
    if (problem) throw new Error(problem);
  }
  const { host, path } = reviewEndpoint(pullRequest);
  const answer = await run(
    'gh',
    ['api', '--hostname', host, '--method', 'POST', path, '--input', '-'],
    { input: JSON.stringify(review) },
  );
  const posted = parseJson(answer, 'gh');
  if (!isObject(posted) || typeof posted.html_url !== 'string') {
    throw new Error('GitHub did not confirm the review. Look at the pull request.');
  }
  return { url: posted.html_url };
}
