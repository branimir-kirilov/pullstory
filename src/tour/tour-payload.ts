import { blocksIn } from './blocks.ts';
import { filesOf, type CheckedTour } from './check-tour.ts';
import { describeFiles } from './coverage.ts';
import type { SkippedFile, UncoveredFile } from './left-out.ts';
import { countAdded } from '../diff/diff.ts';
import type { Scope, StoryFiles } from '../diff/story-files.ts';
import type { Check, CodeRef, FindLineCheck, QuizCheck, TourPart } from './tour.ts';
import type { DiffLine, FileDiff, PullRequest } from '../shared/types.ts';

export interface Snippet {
  file: string;
  line: number | null;
  blocks: DiffLine[][];
}

export interface FindLineOnPage extends Omit<FindLineCheck, 'code'> {
  code: Snippet;
}

export type CheckOnPage = QuizCheck | FindLineOnPage;

export interface PartOnPage {
  title: string;
  before?: string;
  now: string;
  keyCode: Snippet;
  code: Snippet[];
  files: string[];
  check?: CheckOnPage;
}

export interface TourPreview {
  pullRequest: PullRequest;
  scope: Scope;
  codeLines: number;
}

export interface TourPayload extends TourPreview {
  reviewer: string;
  codeFiles: number;
  title: string;
  summary: string;
  parts: PartOnPage[];
  tryByHand: string;
  uncovered: UncoveredFile[];
  skipped: SkippedFile[];
}

const sumAdded = (files: readonly FileDiff[]): number =>
  files.reduce((sum, file) => sum + countAdded(file), 0);

function snippetOf({ file, lines }: CodeRef, files: readonly FileDiff[]): Snippet {
  const diff = files.find(({ path }) => path === file);
  if (!diff) throw new Error(`${file} is not in the changed code.`);
  return {
    file,
    line: lines?.from ?? null,
    blocks: lines ? blocksIn(diff, lines) : diff.hunks,
  };
}

const checkOnPage = (check: Check, files: readonly FileDiff[]): CheckOnPage =>
  check.kind === 'quiz'
    ? check
    : { ...check, code: snippetOf(check.code, files) };

function partOnPage(part: TourPart, files: readonly FileDiff[]): PartOnPage {
  const { check, keyCode, code, ...texts } = part;
  return {
    ...texts,
    keyCode: snippetOf(keyCode, files),
    code: code.map((ref) => snippetOf(ref, files)),
    files: filesOf(part),
    ...(check && { check: checkOnPage(check, files) }),
  };
}

export const buildPreview = (
  pullRequest: PullRequest,
  { scope, files }: StoryFiles,
): TourPreview => ({ pullRequest, scope, codeLines: sumAdded(files) });

export function buildPayload(
  pullRequest: PullRequest,
  reviewer: string,
  { tour, uncovered }: CheckedTour,
  story: StoryFiles,
): TourPayload {
  const { files } = story;
  return {
    ...buildPreview(pullRequest, story),
    reviewer,
    codeFiles: files.length,
    title: tour.title,
    summary: tour.summary,
    parts: tour.parts.map((part) => partOnPage(part, files)),
    tryByHand: tour.tryByHand,
    uncovered,
    skipped: describeFiles(story.skipped),
  };
}
