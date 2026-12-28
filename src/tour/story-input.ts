import { classify } from '../diff/classify.ts';
import type { StoryFiles } from '../diff/story-files.ts';
import type { DiffLine, FileDiff, PullRequest } from '../shared/types.ts';

const MAX_CHARACTERS = 600_000;
const SCRIPT = /\.[cm]?[jt]sx?$/;
const IMPORT = /^import\s.*from\s+['"][^'"]+['"];?$/;

function showLine({ kind, text, newLine }: DiffLine): string {
  if (kind === 'removed') return `-|${text}`;
  return `${newLine}${kind === 'added' ? '+' : ' '}|${text}`;
}

function showFile({ path, hunks }: FileDiff): string {
  const isNoise = ({ text }: DiffLine): boolean =>
    text.trim() === '' || (SCRIPT.test(path) && IMPORT.test(text));
  const shown = hunks
    .map((hunk) => hunk.filter((line) => !isNoise(line)).map(showLine))
    .filter((lines) => lines.length > 0)
    .map((lines) => lines.join('\n'));
  return [`=== ${path}`, shown.join('\n...\n')].join('\n');
}

export function buildStoryInput(
  { title, description }: Pick<PullRequest, 'title' | 'description'>,
  { scope, files }: StoryFiles,
  all: readonly FileDiff[],
): string {
  const tests = all.filter(
    (file) => classify(file.path) === 'tests' && !files.includes(file),
  );
  const input = [
    `# Title\n${title}`,
    `# Description\n${description || '(none)'}`,
    `# Changed tests, names only\n${tests.map(({ path }) => path).join('\n') || '(none)'}`,
    `# Changed ${scope === 'code' ? 'code' : 'text'}\n${files.map(showFile).join('\n')}`,
  ].join('\n\n');
  if (input.length > MAX_CHARACTERS) {
    throw new Error(
      `This pull request is too big: ${Math.round(input.length / 1000)} KB after trimming, and the limit is ${MAX_CHARACTERS / 1000} KB.`,
    );
  }
  return input;
}
