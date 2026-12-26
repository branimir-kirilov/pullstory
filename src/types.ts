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

export interface Ref {
  file: string;
  line: number;
}

export type Source =
  | 'description'
  | 'late in description'
  | 'not in description';

interface ReferencedCard {
  text: string;
  source: Source;
  refs: Ref[];
}

export interface SummaryCard extends ReferencedCard {
  type: 'summary';
}

export interface ShowCard extends ReferencedCard {
  type: 'show';
  before?: string;
  after?: string;
  note?: string;
}

export interface GuessCard extends ReferencedCard {
  type: 'guess';
  options: string[];
  answer: number;
  why: string;
}

export interface DecideCard extends ReferencedCard {
  type: 'decide';
  short: string;
}

export interface EndCard {
  type: 'end';
  text: string;
}

export type Card = SummaryCard | ShowCard | GuessCard | DecideCard | EndCard;

export interface Story {
  cards: Card[];
  leftOut: string[];
}
