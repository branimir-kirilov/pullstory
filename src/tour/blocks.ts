import type { DiffLine, FileDiff } from '../shared/types.ts';
import type { LineRange } from './tour.ts';

export function blocksIn(
  { path, hunks }: FileDiff,
  { from, to }: LineRange,
): DiffLine[][] {
  const isInside = ({ newLine }: DiffLine): boolean =>
    newLine !== null && newLine >= from && newLine <= to;
  const blocks = hunks
    .filter((hunk) => hunk.some(isInside))
    .map((hunk) =>
      hunk.slice(hunk.findIndex(isInside), hunk.findLastIndex(isInside) + 1),
    );
  if (blocks.length === 0) {
    throw new Error(`${path}:${from}-${to} is not in the diff`);
  }
  return blocks;
}
