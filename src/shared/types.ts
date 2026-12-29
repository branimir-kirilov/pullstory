export type LineKind = 'added' | 'removed' | 'context';

export interface DiffLine {
  kind: LineKind;
  text: string;
  newLine: number | null;
}

export interface FileDiff {
  path: string;
  hunks: DiffLine[][];
}

export type FileKind = 'code' | 'tests' | 'docs' | 'generated';

export type CheckResult = 'passed' | 'failed' | 'running';

export interface WaitingPullRequest {
  number: number;
  url: string;
  title: string;
  repository: string;
  author: string;
  authorName: string;
  createdAt: string;
  isDraft: boolean;
  additions: number;
  deletions: number;
  changedFiles: number;
  comments: number;
  checks: CheckResult | null;
}

export interface Account {
  login: string;
  name: string;
  email?: string;
}

export interface WaitingList {
  account: Account;
  avatarUrl: string | null;
  pullRequests: WaitingPullRequest[];
  unreadable?: number;
}

export interface PullRequest {
  number: number;
  url: string;
  title: string;
  description: string;
  author: Account;
  createdAt: string;
  state: string;
  headSha: string;
  checks: CheckResult | null;
  additions: number;
  deletions: number;
  changedFiles: number;
}
