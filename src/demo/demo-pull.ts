import { countAdded } from '../diff/diff.ts';
import { chooseFiles } from '../diff/story-files.ts';
import type {
  CheckResult,
  DiffLine,
  FileDiff,
  LineKind,
  PullRequest,
  WaitingPullRequest,
} from '../shared/types.ts';
import { checkTour, type CheckedTour } from '../tour/check-tour.ts';
import { tourWithoutParts } from '../tour/make-tour.ts';
import {
  buildPayload,
  buildPreview,
  type TourPayload,
  type TourPreview,
} from '../tour/tour-payload.ts';
import type { Tour } from '../tour/tour.ts';

export const DEMO_READER = 'reader-example';
const REPOSITORY = 'example/library';
const DAY = 24 * 60 * 60 * 1000;

export interface DemoSource {
  number: number;
  title: string;
  description: string;
  author: { login: string; name: string };
  daysAgo: number;
  isDraft: boolean;
  comments: number;
  checks: CheckResult | null;
  files: FileDiff[];
  tour: Tour | null;
}

export interface DemoPull {
  item: WaitingPullRequest;
  checked: CheckedTour;
  preview: TourPreview;
  payload: TourPayload;
}

const KINDS: Record<string, LineKind> = { '+': 'added', '-': 'removed' };

export function hunk(start: number, text: string): DiffLine[] {
  const lines = text.replace(/^\n|\n$/g, '').split('\n');
  const isNew = (line: string): boolean => !line.startsWith('-');
  return lines.map((line, index) => ({
    kind: KINDS[line.charAt(0)] ?? 'context',
    text: line.slice(1),
    newLine: isNew(line) ? start + lines.slice(0, index).filter(isNew).length : null,
  }));
}

const countRemoved = ({ hunks }: FileDiff): number =>
  hunks.flat().filter(({ kind }) => kind === 'removed').length;

const sum = (
  files: readonly FileDiff[],
  count: (file: FileDiff) => number,
): number => files.reduce((total, file) => total + count(file), 0);

function pullRequestOf(source: DemoSource): PullRequest {
  const { number, title, description, author, checks, files } = source;
  return {
    number,
    url: `https://github.com/${REPOSITORY}/pull/${number}`,
    title,
    description,
    author,
    createdAt: new Date(Date.now() - source.daysAgo * DAY).toISOString(),
    state: 'OPEN',
    headSha: '0'.repeat(40),
    checks,
    additions: sum(files, countAdded),
    deletions: sum(files, countRemoved),
    changedFiles: files.length,
  };
}

export function toDemoPull(source: DemoSource): DemoPull {
  const pullRequest = pullRequestOf(source);
  const story = chooseFiles(source.files);
  const checked = source.tour
    ? checkTour(source.tour, story.files)
    : tourWithoutParts(pullRequest, story.files);
  const { number, url, title, createdAt, additions, deletions, changedFiles } =
    pullRequest;
  return {
    item: {
      number,
      url,
      title,
      repository: REPOSITORY,
      author: source.author.login,
      authorName: source.author.name,
      createdAt,
      isDraft: source.isDraft,
      additions,
      deletions,
      changedFiles,
      comments: source.comments,
      checks: source.checks,
    },
    checked,
    preview: buildPreview(pullRequest, story),
    payload: buildPayload(pullRequest, DEMO_READER, checked, story),
  };
}
