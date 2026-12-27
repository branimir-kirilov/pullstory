import type { StoryPayload } from '../src/types.ts';

const TWO_DAYS_AGO = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000);

export const SAMPLE: StoryPayload = {
  pullRequest: {
    number: 42,
    url: 'https://github.com/example/library/pull/42',
    title: 'feat(loans): let members renew a book themselves (LIB-7)',
    description: 'Members can renew a book from their account page.',
    author: { login: 'mira-example', name: 'Mira Stone' },
    createdAt: TWO_DAYS_AGO.toISOString(),
    state: 'OPEN',
    headSha: '0000000000000000000000000000000000000000',
    additions: 1840,
    deletions: 212,
    changedFiles: 23,
  },
  codeLines: 460,
  story: {
    cards: [
      {
        type: 'summary',
        text: 'Members can now renew a book themselves, once. Late fees stop on the day they renew, not on the day the book comes back.',
        refs: [{ file: 'src/loans/renew-loan.ts', line: 18 }],
      },
      {
        type: 'show',
        text: 'Anna is three days late. She renews the book online instead of bringing it to the desk.',
        change: { before: '3.00', after: '1.50' },
        note: 'Her fee stops growing the moment she renews.',
        refs: [{ file: 'src/fees/late-fee.ts', line: 31 }],
      },
      {
        type: 'show',
        text: 'Somebody else is waiting for the same book. Anna no longer sees the renew button, and is told when to return it.',
        refs: [{ file: 'src/loans/renew-loan.ts', line: 27 }],
      },
    ],
    leftOut: ['Renewals now appear in the monthly report.'],
  },
};
