import { markHidden } from './hidden-text.ts';

export const say = (text: string): void =>
  void process.stderr.write(`${markHidden(text)}\n`);
