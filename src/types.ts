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

export interface PullRequest {
  number: number;
  url: string;
  title: string;
  description: string;
  author: { login: string; name: string };
  createdAt: string;
  state: string;
  headSha: string;
  additions: number;
  deletions: number;
  changedFiles: number;
}
