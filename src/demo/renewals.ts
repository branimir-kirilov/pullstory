import { hunk, type DemoSource } from './demo-pull.ts';

const RENEW = 'src/loans/renew-loan.ts';
const FEE = 'src/fees/late-fee.ts';
const CARD = 'src/app/loan-card.tsx';
const REMINDER = 'src/reminders/due-soon.ts';

const lockFile = Array.from({ length: 118 }, (_, index) =>
  [
    `+    "node_modules/example-part-${index}": {`,
    `+      "version": "1.${index}.0",`,
    '+      "dev": true,',
    '+      "license": "MIT",',
    '+      "engines": {',
    '+        "node": ">=20"',
    '+      }',
    '+    },',
  ].join('\n'),
).join('\n');

const files: DemoSource['files'] = [
  {
    path: RENEW,
    hunks: [
      hunk(10, `
   async renew(loanId: string, member: Member): Promise<Loan> {
     const loan = await this.loans.find(loanId);
-    if (!member.isStaff) throw new Error('Only staff can renew');
+    if (loan.memberId !== member.id && !member.isStaff) {
+      throw new Error('Not your loan');
+    }
+    if (loan.renewals >= 1) throw new Error('Already renewed');
+    const waiting = await this.queue.count(loan.bookId);
+    if (waiting > 0) throw new Error('Somebody is waiting');
     const dueAt = addDays(loan.dueAt, LOAN_DAYS);
-    return this.loans.save({ ...loan, dueAt });
+    const renewals = loan.renewals + 1;
+    return this.loans.save({ ...loan, dueAt, renewals, renewedAt: today() });
   }`),
    ],
  },
  {
    path: FEE,
    hunks: [
      hunk(28, `
 export function lateFee(loan: Loan, today: Date): number {
-  const end = loan.returnedAt ?? today;
+  const end = loan.renewedAt ?? loan.returnedAt ?? today;
   const days = Math.max(0, daysBetween(loan.dueAt, end));
   return days * DAILY_FEE;
 }`),
    ],
  },
  {
    path: CARD,
    hunks: [
      hunk(14, `
 export function LoanCard({ loan, onRenew }: LoanCardProps) {
+  const canRenew = loan.renewals === 0 && loan.waiting === 0;
   return (
     <Card title={loan.book.title}>
       <DueDate date={loan.dueAt} />
-      <p>Ask at the desk to renew this book.</p>
+      {canRenew ? (
+        <Button onPress={() => onRenew(loan.id)}>Renew</Button>
+      ) : (
+        <p>You can't renew this book.</p>
+      )}
     </Card>
   );
 }`),
    ],
  },
  {
    path: REMINDER,
    hunks: [
      hunk(8, `
 export async function remindMembers(loans: Loan[]): Promise<void> {
-  for (const loan of loans.filter(isDueTomorrow)) {
+  for (const loan of loans.filter(isDueInTwoDays)) {
+    const link = loan.renewals === 0 ? renewLink(loan) : null;
     await send(loan.member, {
       title: 'Your book is due soon',
-      text: loan.book.title,
+      text: link ? \`\${loan.book.title}. Renew it: \${link}\` : loan.book.title,
     });
   }
 }`),
    ],
  },
  {
    path: 'src/reports/monthly.ts',
    hunks: [
      hunk(5, `
   loans: count(loans),
+  renewals: sum(loans, ({ renewals }) => renewals),
   returns: count(returns),`),
    ],
  },
  {
    path: 'test/renew-loan.test.ts',
    hunks: [
      hunk(1, `
+test('a member renews a loan once', async () => {
+  const loan = await renew(LOAN, MEMBER);
+  assert.equal(loan.renewals, 1);
+  await assert.rejects(renew(LOAN, MEMBER), /Already renewed/);
+});
+
+test('a member cannot renew the loan of another member', async () => {
+  await assert.rejects(renew(LOAN, OTHER), /Not your loan/);
+});`),
    ],
  },
  {
    path: 'docs/loans.md',
    hunks: [hunk(12, `
+## Renew a book
+
+A member can renew a book once, when nobody waits for it.`)],
  },
  { path: 'package-lock.json', hunks: [hunk(210, lockFile)] },
];

export const renewals: DemoSource = {
  number: 42,
  title: 'feat(loans): let members renew a book themselves (LIB-7)',
  description: `## Why

Members call the desk **only** to renew a book. That is one call in three.

| Who | What they can renew |
| --- | --- |
| Member | Their own loan, once |
| Staff | Any loan |

## Checked

- [x] Tests for the new rules
- [x] The late fee with \`renewedAt\`
- [ ] The text of the reminder in other languages`,
  author: { login: 'mira-example', name: 'Mira Stone' },
  daysAgo: 6,
  isDraft: false,
  comments: 3,
  checks: 'passed',
  files,
  tour: {
    title: 'Members renew their own books',
    summary:
      'Members can renew a book themselves, once. The late fee stops on the day they renew, and the reminder has a link to do it.',
    parts: [
      {
        title: 'Members can renew their own loan',
        before: 'Only staff could renew a loan. Members had to call the desk.',
        now: 'A member can renew their own loan. Staff can still renew any loan.',
        keyCode: { file: RENEW, lines: { from: 12, to: 14 } },
        code: [{ file: RENEW }],
      },
      {
        title: 'A loan is renewed only once',
        before: 'Staff could renew a loan again and again.',
        now: 'A second renewal is refused. A renewal is also refused when somebody else waits for the book.',
        keyCode: { file: RENEW, lines: { from: 15, to: 17 } },
        code: [{ file: RENEW, lines: { from: 15, to: 20 } }],
        check: {
          kind: 'find-line',
          question: 'Two members want the same book. Which line stops the first one from keeping it?',
          code: { file: RENEW, lines: { from: 12, to: 20 } },
          answer: 17,
          why: 'It refuses the renewal when one other member is in the queue.',
        },
      },
      {
        title: 'The late fee stops at the renewal',
        before: 'The fee grew until the book came back.',
        now: 'The fee grows only until the day of the renewal.',
        keyCode: { file: FEE, lines: { from: 28, to: 32 } },
        code: [{ file: FEE }],
        check: {
          kind: 'quiz',
          question: 'A book is 3 days late when it is renewed. It comes back 5 days later. The fee is 0.50 a day. What does the member pay?',
          options: ['Nothing', '1.50', '4.00'],
          answer: 1,
          why: 'Only the 3 days before the renewal count.',
        },
      },
      {
        title: 'The app shows a Renew button',
        before: 'The app told members to ask at the desk.',
        now: 'The loan has a Renew button. When a renewal is not possible, the app says so.',
        keyCode: { file: CARD, lines: { from: 15, to: 23 } },
        code: [{ file: CARD }],
      },
      {
        title: 'The reminder comes earlier, with a link',
        before: 'Members got the reminder one day before the due date.',
        now: 'The reminder comes two days before. It has a link to renew the book.',
        keyCode: { file: REMINDER, lines: { from: 9, to: 13 } },
        code: [{ file: REMINDER }],
        check: {
          kind: 'quiz',
          question: 'A member already renewed the book once. What does the reminder show?',
          options: [
            'The title and a link to renew',
            'Only the title',
            'There is no reminder',
          ],
          answer: 1,
          why: 'The link is only for a loan without a renewal.',
        },
      },
    ],
    tryByHand:
      'Renew a late loan as a member and look at the fee. Then try to renew it again.',
  },
};
