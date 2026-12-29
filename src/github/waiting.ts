import { isObject, parseJson, textOf, type JsonObject } from '../shared/json.ts';
import { run } from '../shared/run.ts';
import type { CheckResult, WaitingList, WaitingPullRequest } from '../shared/types.ts';

const QUERY = `{
  viewer { login name avatarUrl(size: 96) }
  search(
    query: "is:pr is:open archived:false review-requested:@me sort:created-asc"
    type: ISSUE
    first: 100
  ) {
    nodes {
      ... on PullRequest {
        number
        url
        title
        createdAt
        isDraft
        additions
        deletions
        changedFiles
        totalCommentsCount
        repository { nameWithOwner }
        author { login ... on User { name } }
        commits(last: 1) { nodes { commit { statusCheckRollup { state } } } }
      }
    }
  }
}`;

const RESULTS: Record<string, CheckResult> = {
  SUCCESS: 'passed',
  FAILURE: 'failed',
  ERROR: 'failed',
  PENDING: 'running',
  EXPECTED: 'running',
};

const inside = (raw: unknown, ...path: readonly string[]): unknown =>
  path.reduce<unknown>(
    (value, key) =>
      isObject(value) ? value[key] : Array.isArray(value) ? value[Number(key)] : null,
    raw,
  );

const checksOf = (raw: JsonObject): CheckResult | null => {
  const state = inside(raw, 'commits', 'nodes', '0', 'commit', 'statusCheckRollup', 'state');
  return RESULTS[String(state)] ?? null;
};

function toWaiting(raw: unknown): WaitingPullRequest | null {
  const repository = inside(raw, 'repository', 'nameWithOwner');
  if (!isObject(raw) || typeof repository !== 'string') return null;
  const author = textOf(inside(raw, 'author', 'login'), 'ghost');
  return {
    number: Number(raw.number),
    url: String(raw.url),
    title: String(raw.title),
    repository,
    author,
    authorName: textOf(inside(raw, 'author', 'name'), author),
    createdAt: String(raw.createdAt),
    isDraft: raw.isDraft === true,
    additions: Number(raw.additions),
    deletions: Number(raw.deletions),
    changedFiles: Number(raw.changedFiles),
    comments: Number(raw.totalCommentsCount ?? 0),
    checks: checksOf(raw),
  };
}

export function toWaitingList(raw: unknown): WaitingList {
  const login = inside(raw, 'data', 'viewer', 'login');
  if (typeof login !== 'string') {
    throw new Error('GitHub did not say which account you use.');
  }
  const avatarUrl = inside(raw, 'data', 'viewer', 'avatarUrl');
  const nodes = inside(raw, 'data', 'search', 'nodes');
  if (!Array.isArray(nodes)) throw new Error('GitHub answered without a list.');
  const pullRequests = nodes.map(toWaiting).filter((item) => item !== null);
  return {
    account: { login, name: textOf(inside(raw, 'data', 'viewer', 'name'), login) },
    avatarUrl: typeof avatarUrl === 'string' ? avatarUrl : null,
    pullRequests,
    unreadable: nodes.length - pullRequests.length,
  };
}

export async function fetchWaiting(): Promise<WaitingList> {
  const answer = await run('gh', ['api', 'graphql', '-f', `query=${QUERY}`]);
  return toWaitingList(parseJson(answer, 'gh'));
}
