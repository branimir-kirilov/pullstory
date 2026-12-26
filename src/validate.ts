import { isObject, type JsonObject } from './json.ts';
import type { Card, FileDiff, LineKind, Ref, Source, Story } from './types.ts';

export interface CheckedStory {
  story: Story;
  problems: string[];
}

type LineLookup = (ref: Ref) => LineKind | undefined;

const MAX_WORDS = 45;
const MAX_DECISIONS = 3;
const SOURCES: readonly Source[] = [
  'description',
  'late in description',
  'not in description',
];

const isText = (value: unknown): value is string =>
  typeof value === 'string' && value.trim() !== '';

const isSource = (value: unknown): value is Source =>
  SOURCES.some((source) => source === value);

const isRef = (value: unknown): value is Ref =>
  isObject(value) && isText(value.file) && Number.isInteger(value.line);

const optionalText = (raw: JsonObject, key: string): Record<string, string> => {
  const value = raw[key];
  return isText(value) ? { [key]: value } : {};
};

export function lineLookup(files: readonly FileDiff[]): LineLookup {
  const kinds = new Map(
    files.flatMap(({ path, hunks }) =>
      hunks
        .flat()
        .filter(({ newLine }) => newLine !== null)
        .map(({ kind, newLine }) => [`${path}:${newLine}`, kind] as const),
    ),
  );
  return ({ file, line }) => kinds.get(`${file}:${line}`);
}

function readRefs(raw: unknown, kindOf: LineLookup): Ref[] {
  const refs = Array.isArray(raw) ? raw.filter(isRef) : [];
  const missing = refs.find((ref) => !kindOf(ref));
  if (missing) {
    throw new Error(`${missing.file}:${missing.line} is not in the diff`);
  }
  if (!refs.some((ref) => kindOf(ref) === 'added')) {
    throw new Error('it points to no added line');
  }
  return refs.map(({ file, line }) => ({ file, line }));
}

function readGuess(raw: JsonObject): {
  options: string[];
  answer: number;
  why: string;
} {
  const options = Array.isArray(raw.options) ? raw.options.filter(isText) : [];
  const answer = Number(raw.answer);
  if (options.length < 2 || !Number.isInteger(answer) || !options[answer]) {
    throw new Error('its options or its answer are missing');
  }
  if (!isText(raw.why)) throw new Error('its answer has no explanation');
  return { options, answer, why: raw.why };
}

function readCard(raw: unknown, kindOf: LineLookup): Card {
  if (!isObject(raw) || !isText(raw.text)) throw new Error('it has no text');
  const { type, text, source } = raw;
  if (text.split(/\s+/).length > MAX_WORDS) throw new Error('it is too long');
  if (type === 'end') return { type, text };
  if (!isSource(source)) throw new Error('it has no source');

  const base = { text, source, refs: readRefs(raw.refs, kindOf) };
  if (type === 'summary') return { type, ...base };
  if (type === 'guess') return { type, ...base, ...readGuess(raw) };
  if (type === 'decide') {
    return { type, ...base, short: isText(raw.short) ? raw.short : text };
  }
  if (type === 'show') {
    const hasBoth = isText(raw.before) && isText(raw.after);
    return {
      type,
      ...base,
      ...(hasBoth && {
        ...optionalText(raw, 'before'),
        ...optionalText(raw, 'after'),
      }),
      ...optionalText(raw, 'note'),
    };
  }
  throw new Error(`"${String(type)}" is not a kind of card`);
}

function checkShape(cards: readonly Card[]): void {
  const count = (type: Card['type']): number =>
    cards.filter((card) => card.type === type).length;
  if (cards[0]?.type !== 'summary' || count('summary') !== 1) {
    throw new Error('The story has no usable summary at the start.');
  }
  if (cards.at(-1)?.type !== 'end' || count('end') !== 1) {
    throw new Error('The story has no clear end.');
  }
  if (count('guess') > 1 || count('decide') > MAX_DECISIONS) {
    throw new Error('The story asks too many questions.');
  }
}

export function checkStory(
  raw: unknown,
  files: readonly FileDiff[],
): CheckedStory {
  if (!isObject(raw) || !Array.isArray(raw.cards)) {
    throw new Error('Claude Code wrote no cards.');
  }
  const kindOf = lineLookup(files);
  const cards: Card[] = [];
  const problems: string[] = [];
  for (const [index, card] of raw.cards.entries()) {
    try {
      cards.push(readCard(card, kindOf));
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      problems.push(`Card ${index + 1} was dropped: ${reason}.`);
    }
  }
  try {
    checkShape(cards);
  } catch (error) {
    throw new Error(
      [error instanceof Error ? error.message : String(error), ...problems].join(
        '\n',
      ),
      { cause: error },
    );
  }
  const leftOut = Array.isArray(raw.leftOut) ? raw.leftOut.filter(isText) : [];
  return { story: { cards, leftOut }, problems };
}
