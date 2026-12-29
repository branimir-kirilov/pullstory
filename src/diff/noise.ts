import type { DiffLine } from '../shared/types.ts';

const SCRIPT = /\.[cm]?[jt]sx?$/;
const IMPORT =
  /^import [\w$*{},]+(?: [\w$*{},]+)* from (['"])[\w@./~#$:-]+\1;?$/;

export const isNoise = (path: string, { text }: DiffLine): boolean =>
  text.trim() === '' || (SCRIPT.test(path) && IMPORT.test(text));
