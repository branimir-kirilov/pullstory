import type { DiffLine } from './types.ts';

const COMMENT = /^\s*(\/\/|\/\*|\*(\s|\/|$)|#\s|--\s|<!--)/;
const WORD = /[\p{L}\p{N}]/u;

export const isChoosable = ({ newLine, text }: DiffLine): boolean =>
  newLine !== null && WORD.test(text) && !COMMENT.test(text);
