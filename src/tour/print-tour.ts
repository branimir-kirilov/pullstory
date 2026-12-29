import { blocksIn } from './blocks.ts';
import { filesOf, type CheckedTour } from './check-tour.ts';
import { describeFiles } from './coverage.ts';
import { describeSkipped, describeUncovered } from './left-out.ts';
import type { StoryFiles } from '../diff/story-files.ts';
import type { Check, KeyCode, TourPart } from './tour.ts';
import type { DiffLine, FileDiff, PullRequest } from '../shared/types.ts';

const MARKS = { added: '+', removed: '-', context: ' ' } as const;

const indent = (lines: readonly string[]): string[] =>
  lines.map((line) => `   ${line}`);

const printLine = ({ kind, text, newLine }: DiffLine): string =>
  `${String(newLine ?? '').padStart(5)} ${MARKS[kind]} ${text}`;

function printCode({ file, lines }: KeyCode, files: readonly FileDiff[]): string[] {
  const diff = files.find(({ path }) => path === file);
  if (!diff) return [file];
  const blocks = blocksIn(diff, lines).map((block) => block.map(printLine).join('\n   '));
  return [file, blocks.join('\n     ...\n   ')];
}

function printCheck(check: Check, files: readonly FileDiff[]): string[] {
  if (check.kind === 'quiz') {
    return [
      `Quiz: ${check.question}`,
      ...check.options.map((option, index) => `${index + 1}) ${option}`),
      `Answer: ${check.answer + 1}. ${check.why}`,
    ];
  }
  return [
    `Find the line: ${check.question}`,
    ...printCode(check.code, files),
    `Answer: line ${check.answer}. ${check.why}`,
  ];
}

function printPart(
  part: TourPart,
  index: number,
  files: readonly FileDiff[],
): string {
  return [
    `${index + 1}. ${part.title}`,
    ...indent([
      ...(part.before ? [`Before: ${part.before}`] : []),
      `Now: ${part.now}`,
      ...printCode(part.keyCode, files),
      `Files: ${filesOf(part).join(', ')}`,
      ...(part.check ? printCheck(part.check, files) : []),
    ]),
  ].join('\n');
}

export function printTour(
  { number, title, author }: PullRequest,
  { tour, uncovered }: CheckedTour,
  { files, skipped }: StoryFiles,
): string {
  return [
    `PR ${number} by ${author.name}: ${title}`,
    `${tour.title}\n${tour.summary}`,
    ...tour.parts.map((part, index) => printPart(part, index, files)),
    `Try by hand: ${tour.tryByHand}`,
    [
      `Not fully shown (${uncovered.length} of ${files.length} files):`,
      ...indent(uncovered.map(describeUncovered)),
    ].join('\n'),
    [
      `Left out (${skipped.length} files):`,
      ...indent(describeFiles(skipped).map(describeSkipped)),
    ].join('\n'),
  ].join('\n\n');
}
