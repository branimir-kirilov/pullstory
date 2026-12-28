import { isChoosable } from '../diff/choosable.ts';
import { isObject, type JsonObject } from '../shared/json.ts';
import type {
  Check,
  CodeRef,
  FindLineCheck,
  KeyCode,
  LineRange,
  QuizCheck,
  Tour,
  TourPart,
} from './tour.ts';
import type { DiffLine, FileDiff } from '../shared/types.ts';

export interface CheckedTour {
  tour: Tour;
  uncovered: string[];
  problems: string[];
}

interface Checked<T> {
  value: T;
  problems: string[];
}

const MAX_LINES_ON_CARD = 20;
const MIN_LINES_TO_CHOOSE = 3;

const isText = (value: unknown): value is string =>
  typeof value === 'string' && value.trim() !== '';

const isRange = (value: unknown): value is LineRange =>
  isObject(value) &&
  Number.isInteger(value.from) &&
  Number.isInteger(value.to) &&
  Number(value.from) <= Number(value.to);

const reasonOf = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

function readText(raw: JsonObject, key: string): string {
  const value = raw[key];
  if (!isText(value)) throw new Error(`"${key}" is missing`);
  return value;
}

function findFile(path: unknown, files: readonly FileDiff[]): FileDiff {
  const file = files.find((candidate) => candidate.path === path);
  if (!file) throw new Error(`${String(path)} is not in the changed code`);
  return file;
}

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

function readKeyCode(raw: unknown, files: readonly FileDiff[]): KeyCode {
  if (!isObject(raw) || !isRange(raw.lines)) {
    throw new Error('its key code has no lines');
  }
  const { from, to } = raw.lines;
  const file = findFile(raw.file, files);
  const where = `${file.path}:${from}-${to}`;
  const lines = blocksIn(file, { from, to }).flat();
  if (lines.length > MAX_LINES_ON_CARD) {
    throw new Error(`${where} is too long for a card`);
  }
  if (lines.every(({ kind }) => kind === 'context')) {
    throw new Error(`${where} has no changed line`);
  }
  return { file: file.path, lines: { from, to } };
}

function readCodeRef(raw: unknown, files: readonly FileDiff[]): CodeRef {
  if (!isObject(raw)) throw new Error('it has no file');
  const file = findFile(raw.file, files);
  if (raw.lines === undefined) return { file: file.path };
  if (!isRange(raw.lines)) throw new Error(`${file.path} has wrong lines`);
  const { from, to } = raw.lines;
  blocksIn(file, { from, to });
  return { file: file.path, lines: { from, to } };
}

function readQuiz(raw: JsonObject): QuizCheck {
  const options = Array.isArray(raw.options) ? raw.options.filter(isText) : [];
  const { answer } = raw;
  if (options.length !== 3 || new Set(options).size !== 3) {
    throw new Error('it needs three different options');
  }
  if (typeof answer !== 'number' || !options[answer]) {
    throw new Error('its answer is not one of the options');
  }
  return {
    kind: 'quiz',
    question: readText(raw, 'question'),
    options,
    answer,
    why: readText(raw, 'why'),
  };
}

function readFindLine(
  raw: JsonObject,
  files: readonly FileDiff[],
): FindLineCheck {
  const code = readKeyCode(raw.code, files);
  const { answer } = raw;
  const choices = blocksIn(findFile(code.file, files), code.lines)
    .flat()
    .filter(isChoosable);
  if (choices.length < MIN_LINES_TO_CHOOSE) {
    throw new Error('it has too few lines to choose from');
  }
  if (
    typeof answer !== 'number' ||
    !choices.some(({ kind, newLine }) => kind === 'added' && newLine === answer)
  ) {
    throw new Error('its answer is not an added line of its code');
  }
  return {
    kind: 'find-line',
    question: readText(raw, 'question'),
    code,
    answer,
    why: readText(raw, 'why'),
  };
}

function readCheck(raw: unknown, files: readonly FileDiff[]): Check {
  if (isObject(raw) && raw.kind === 'quiz') return readQuiz(raw);
  if (isObject(raw) && raw.kind === 'find-line') return readFindLine(raw, files);
  throw new Error('its kind is unknown');
}

function readEach<T>(
  raws: readonly unknown[],
  read: (raw: unknown) => T,
  describe: (index: number, reason: string) => string,
): Checked<T[]> {
  const value: T[] = [];
  const problems: string[] = [];
  for (const [index, raw] of raws.entries()) {
    try {
      value.push(read(raw));
    } catch (error) {
      problems.push(describe(index, reasonOf(error)));
    }
  }
  return { value, problems };
}

function readPart(raw: unknown, files: readonly FileDiff[]): Checked<TourPart> {
  if (!isObject(raw)) throw new Error('it is empty');
  const title = readText(raw, 'title');
  const code = readEach(
    Array.isArray(raw.code) ? raw.code : [],
    (ref) => readCodeRef(ref, files),
    (_, reason) => `"${title}" lost a piece of code: ${reason}.`,
  );
  const check = readEach(
    raw.check === undefined ? [] : [raw.check],
    (value) => readCheck(value, files),
    (_, reason) => `"${title}" lost its check: ${reason}.`,
  );
  const [onlyCheck] = check.value;
  return {
    value: {
      title,
      ...(isText(raw.before) && { before: raw.before }),
      now: readText(raw, 'now'),
      keyCode: readKeyCode(raw.keyCode, files),
      code: code.value,
      ...(onlyCheck && { check: onlyCheck }),
    },
    problems: [...code.problems, ...check.problems],
  };
}

export const filesOf = ({ keyCode, code }: TourPart): string[] => [
  ...new Set([keyCode.file, ...code.map(({ file }) => file)]),
];

export function checkTour(
  raw: unknown,
  files: readonly FileDiff[],
): CheckedTour {
  if (!isObject(raw) || !Array.isArray(raw.parts)) {
    throw new Error('Claude Code wrote no tour.');
  }
  const read = readEach(
    raw.parts,
    (part) => readPart(part, files),
    (index, reason) => `Chapter ${index + 1} was dropped: ${reason}.`,
  );
  const parts = read.value.map(({ value }) => value);
  const problems = [
    ...read.problems,
    ...read.value.flatMap((part) => part.problems),
  ];
  if (parts.length === 0) {
    throw new Error(['The tour has no usable chapter.', ...problems].join('\n'));
  }
  const covered = new Set(parts.flatMap(filesOf));
  return {
    tour: {
      title: readText(raw, 'title'),
      summary: readText(raw, 'summary'),
      parts,
      tryByHand: readText(raw, 'tryByHand'),
    },
    uncovered: files
      .map(({ path }) => path)
      .filter((path) => !covered.has(path)),
    problems,
  };
}
