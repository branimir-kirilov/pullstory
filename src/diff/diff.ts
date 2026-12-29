import { markHidden } from '../shared/hidden-text.ts';
import type { DiffLine, FileDiff } from '../shared/types.ts';

const HUNK = /^@@ -\d+(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/;

const countOf = (value: string | undefined): number =>
  value === undefined ? 1 : Number(value);

const QUOTED = /^"(.*)"$/;
const ESCAPED = /((?:\\[23][0-7]{2})+)|\\(["\\])/g;
const LAST_NAME = / ("b\/(?:[^"\\]|\\.)*"|b\/.*)$/;

const decodeBytes = (octal: string): string =>
  new TextDecoder().decode(
    Uint8Array.from(octal.split('\\').slice(1), (byte) => Number.parseInt(byte, 8)),
  );

function unquote(name: string): string {
  const inner = QUOTED.exec(name)?.[1];
  if (inner === undefined) return name;
  return inner.replace(ESCAPED, (_, bytes?: string, character?: string) =>
    bytes ? decodeBytes(bytes) : (character ?? ''),
  );
}

function pathOf(header: readonly string[]): string {
  const nameAfter = (prefix: string): string | undefined => {
    const line = header.find((text) => text.startsWith(prefix));
    return line && unquote(line.slice(prefix.length).replace(/\t$/, ''));
  };
  const withSide = [
    nameAfter('+++ '),
    nameAfter('--- '),
    unquote(LAST_NAME.exec(header[0] ?? '')?.[1] ?? ''),
  ];
  const side = withSide.find((name) => name && /^[ab]\//.test(name))?.slice(2);
  return markHidden(nameAfter('rename to ') ?? side ?? '');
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
    const text = markHidden(line.slice(1).replace(/\r$/, ''));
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
