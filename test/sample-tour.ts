import { checkTour } from '../src/tour/check-tour.ts';
import { parseDiff } from '../src/diff/diff.ts';
import { buildPayload } from '../src/tour/tour-payload.ts';

const TWO_DAYS_AGO = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000);

const DIFF = `diff --git a/src/loans/renew-loan.ts b/src/loans/renew-loan.ts
--- a/src/loans/renew-loan.ts
+++ b/src/loans/renew-loan.ts
@@ -10,6 +10,12 @@ export class RenewLoan {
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
+    return this.loans.save({ ...loan, dueAt, renewals });
   }
diff --git a/src/fees/late-fee.ts b/src/fees/late-fee.ts
--- a/src/fees/late-fee.ts
+++ b/src/fees/late-fee.ts
@@ -28,5 +28,6 @@ export const DAILY_FEE = 50;
 export function lateFee(loan: Loan, today: Date): number {
-  const end = loan.returnedAt ?? today;
+  const end = loan.renewedAt ?? loan.returnedAt ?? today;
   const days = Math.max(0, daysBetween(loan.dueAt, end));
+  // The day of the renewal is free.
   return days * DAILY_FEE;
 }
diff --git a/src/reports/monthly.ts b/src/reports/monthly.ts
--- a/src/reports/monthly.ts
+++ b/src/reports/monthly.ts
@@ -5,2 +5,3 @@
   loans: count(loans),
+  renewals: sum(loans, ({ renewals }) => renewals),
   returns: count(returns),
`;

const RENEW = 'src/loans/renew-loan.ts';
const FEE = 'src/fees/late-fee.ts';

export const SAMPLE_ANSWER = {
  title: 'Members renew their own books',
  summary:
    'Members can renew a book themselves, once. Late fees stop on the day they renew.',
  parts: [
    {
      title: 'Members can renew their own loan',
      before: 'Only staff could renew a loan.',
      now: 'A member can renew their own loan. Staff can still renew any loan.',
      keyCode: { file: RENEW, lines: { from: 12, to: 14 } },
      code: [{ file: RENEW }],
    },
    {
      title: 'A loan is renewed only once',
      before: 'A loan could be renewed again and again.',
      now: 'A second renewal is refused, and so is one for a book that somebody else waits for.',
      keyCode: { file: RENEW, lines: { from: 15, to: 17 } },
      code: [{ file: RENEW, lines: { from: 15, to: 20 } }],
      check: {
        kind: 'find-line',
        question: 'Two members want the same book. Which line keeps the first from holding on to it?',
        code: { file: RENEW, lines: { from: 12, to: 20 } },
        answer: 17,
        why: 'It refuses the renewal as soon as one other member is in the queue.',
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
        question: 'A book is 3 days late when it is renewed, and comes back 5 days later. The fee is 0.50 a day. What is owed?',
        options: ['Nothing', '1.50', '4.00'],
        answer: 1,
        why: 'Only the 3 days before the renewal count.',
      },
    },
  ],
  tryByHand:
    'Renew a late loan as a member, look at the fee, then try to renew it again.',
};

const files = parseDiff(DIFF);

export const SAMPLE_CHECKED = checkTour(SAMPLE_ANSWER, files);

export const SAMPLE = buildPayload(
  {
    number: 42,
    url: 'https://github.com/example/library/pull/42',
    title: 'feat(loans): let members renew a book themselves (LIB-7)',
    description:
      '## Why\n\nMembers call the desk **only** to renew a book.\n\n| Who | Renews |\n| --- | --- |\n| Member | their own loan, once |\n| Staff | any loan |\n\n- [x] Tests added\n- See `renew-loan.ts`',
    author: { login: 'mira-example', name: 'Mira Stone' },
    createdAt: TWO_DAYS_AGO.toISOString(),
    state: 'OPEN',
    headSha: '0000000000000000000000000000000000000000',
    checks: 'passed',
    additions: 1840,
    deletions: 212,
    changedFiles: 23,
  },
  'reader-example',
  SAMPLE_CHECKED,
  { scope: 'code', files, skipped: [] },
);
