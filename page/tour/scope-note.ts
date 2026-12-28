import type { Scope } from '../../src/diff/story-files.ts';

const NOTES: Record<Exclude<Scope, 'code'>, string> = {
  docs: 'This PR changes only documents.',
  tests: 'This PR changes only tests.',
  'docs-and-tests': 'This PR changes only documents and tests.',
  'no-text':
    'There is no new text to walk through. This PR only moves, deletes or generates files. Look at them on GitHub before you decide.',
};

export const scopeNote = (scope: Scope | undefined): string | null =>
  !scope || scope === 'code' ? null : NOTES[scope];
