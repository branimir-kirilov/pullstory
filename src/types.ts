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

interface ReferencedCard {
  text: string;
  refs: Ref[];
}

export interface SummaryCard extends ReferencedCard {
  type: 'summary';
}

export interface Change {
  before: string;
  after: string;
}

export interface ShowCard extends ReferencedCard {
  type: 'show';
  change?: Change;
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
  commentTitle: string;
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

export interface StoryPayload {
  pullRequest: PullRequest;
  codeLines: number;
  story: Story;
}
