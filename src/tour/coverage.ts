import { classify } from '../diff/classify.ts';
import { isNoise } from '../diff/noise.ts';
import type { DiffLine, FileDiff } from '../shared/types.ts';
import { blocksIn } from './blocks.ts';
import type { SkippedFile, UncoveredFile } from './left-out.ts';
import type { CodeRef, TourPart } from './tour.ts';

const refsOf = ({ keyCode, code, check }: TourPart): CodeRef[] => [
  keyCode,
  ...code,
  ...(check?.kind === 'find-line' ? [check.code] : []),
];

const changedLines = ({ path, hunks }: FileDiff): DiffLine[] =>
  hunks.flat().filter((line) => line.kind !== 'context' && !isNoise(path, line));

export function findUncovered(
  parts: readonly TourPart[],
  files: readonly FileDiff[],
): UncoveredFile[] {
  const refs = parts.flatMap(refsOf);
  return files.flatMap((file) => {
    const own = refs.filter(({ file: path }) => path === file.path);
    const shown = new Set(
      own.flatMap(({ lines }) => (lines ? blocksIn(file, lines) : file.hunks).flat()),
    );
    const changed = changedLines(file);
    const unseen = changed.filter((line) => !shown.has(line)).length;
    return own.length > 0 && unseen === 0
      ? []
      : [{ path: file.path, changed: changed.length, unseen }];
  });
}

export const describeFiles = (files: readonly FileDiff[]): SkippedFile[] =>
  files.map((file) => ({
    path: file.path,
    kind: classify(file.path),
    changed: file.hunks.flat().filter(({ kind }) => kind !== 'context').length,
  }));
