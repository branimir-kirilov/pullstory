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
  createdAt: string;
  isDraft: boolean;
  additions: number;
  deletions: number;
  comments: number;
  checks: CheckResult | null;
}

export interface Account {
  login: string;
  name: string;
}

export interface WaitingList {
  account: Account;
  pullRequests: WaitingPullRequest[];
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
  additions: number;
  deletions: number;
  changedFiles: number;
}
