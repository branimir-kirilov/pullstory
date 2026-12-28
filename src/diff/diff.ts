import type { DiffLine, FileDiff } from '../shared/types.ts';

const HUNK = /^@@ -\d+(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/;

const countOf = (value: string | undefined): number =>
  value === undefined ? 1 : Number(value);

function pathOf(header: readonly string[]): string {
  const find = (prefix: string): string | undefined =>
    header
      .find((line) => line.startsWith(prefix))
      ?.slice(prefix.length)
      .replace(/\t$/, '');
  const fromGitLine = / b\/(.*)$/.exec(header[0] ?? '')?.[1];
  return find('+++ b/') ?? find('--- a/') ?? find('rename to ') ?? fromGitLine ?? '';
}

function readHunk(
  lines: readonly string[],
  start: number,
): { hunk: DiffLine[]; next: number } {
  const [, oldCount, newStart, newCount] = HUNK.exec(lines[start] ?? '') ?? [];
  let oldLeft = countOf(oldCount);
  let newLeft = countOf(newCount);
  let newLine = Number(newStart);
  let index = start + 1;
  const hunk: DiffLine[] = [];

  while ((oldLeft > 0 || newLeft > 0) && index < lines.length) {
    const line = lines[index] ?? '';
    const text = line.slice(1);
    index += 1;
    if (line.startsWith('\\')) continue;
    if (line.startsWith('-')) {
      hunk.push({ kind: 'removed', text, newLine: null });
      oldLeft -= 1;
      continue;
    }
    const isAdded = line.startsWith('+');
    hunk.push({ kind: isAdded ? 'added' : 'context', text, newLine });
    newLine += 1;
    newLeft -= 1;
    if (!isAdded) oldLeft -= 1;
  }
  return { hunk, next: index };
}

export function parseDiff(diff: string): FileDiff[] {
  const lines = diff.split('\n');
  const files: FileDiff[] = [];
  let index = 0;

  while (index < lines.length) {
    if (!lines[index]?.startsWith('diff --git ')) {
      index += 1;
      continue;
    }
    const start = index;
    index += 1;
    while (index < lines.length && !/^(@@ |diff --git )/.test(lines[index] ?? '')) {
      index += 1;
    }
    const path = pathOf(lines.slice(start, index));
    const hunks: DiffLine[][] = [];
    while (HUNK.test(lines[index] ?? '')) {
      const { hunk, next } = readHunk(lines, index);
      hunks.push(hunk);
      index = next;
      if (lines[index]?.startsWith('\\')) index += 1;
    }
    files.push({ path, hunks });
  }
  return files;
}

export const countAdded = ({ hunks }: FileDiff): number =>
  hunks.flat().filter(({ kind }) => kind === 'added').length;
