import { classify } from './classify.ts';
import type { FileDiff } from '../shared/types.ts';

export type Scope = 'code' | 'docs' | 'tests' | 'docs-and-tests' | 'no-text';

export interface StoryFiles {
  scope: Scope;
  files: FileDiff[];
  skipped: FileDiff[];
}

const hasNewText = ({ hunks }: FileDiff): boolean =>
  hunks.some((hunk) =>
    hunk.some(({ newLine, text }) => newLine !== null && text.trim() !== ''),
  );

export function chooseFiles(all: readonly FileDiff[]): StoryFiles {
  const ofKind = (...kinds: readonly string[]): FileDiff[] =>
    all.filter(({ path }) => kinds.includes(classify(path)));
  const code = ofKind('code');
  const others = ofKind('docs', 'tests');
  const files = code.length > 0 ? code : others;
  if (!files.some(hasNewText)) return { scope: 'no-text', files: [...all], skipped: [] };
  const skipped = all.filter((file) => !files.includes(file));
  if (code.length > 0) return { scope: 'code', files, skipped };
  const kinds = new Set(others.map(({ path }) => classify(path)));
  if (kinds.size > 1) return { scope: 'docs-and-tests', files, skipped };
  return { scope: kinds.has('docs') ? 'docs' : 'tests', files, skipped };
}
