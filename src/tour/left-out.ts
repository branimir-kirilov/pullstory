import type { FileKind } from '../shared/types.ts';

export interface UncoveredFile {
  path: string;
  changed: number;
  unseen: number;
}

export interface SkippedFile {
  path: string;
  kind: FileKind;
  changed: number;
}

const KINDS: Record<FileKind, string> = {
  code: 'code',
  tests: 'test',
  docs: 'document',
  generated: 'generated',
};

export const describeUncovered = ({ path, changed, unseen }: UncoveredFile): string =>
  unseen === 0 ? path : `${path}: ${unseen} of ${changed} changed lines not shown`;

export const describeSkipped = ({ path, kind, changed }: SkippedFile): string =>
  `${path} (${KINDS[kind]}, changed lines: ${changed})`;
