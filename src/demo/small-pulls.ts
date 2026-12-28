import { hunk, type DemoSource } from './demo-pull.ts';

const NORMALIZE = 'search/normalize.py';
const HOURS = 'docs/opening-hours.md';
const EVENTS = 'src/events/sign-up.ts';

export const search: DemoSource = {
  number: 47,
  title: 'fix(search): find titles that have accents (LIB-12)',
  description:
    'A search for `cafe` did not find *Café Stories*.\n\nThe test for Greek titles still fails. I will look at it tomorrow.',
  author: { login: 'jonas-example', name: 'Jonas Reed' },
  daysAgo: 1,
  isDraft: true,
  comments: 1,
  checks: 'failed',
  files: [
    {
      path: NORMALIZE,
      hunks: [
        hunk(3, `
+import unicodedata
+
 def normalize(text: str) -> str:
-    return text.strip().lower()
+    plain = unicodedata.normalize("NFKD", text)
+    letters = [c for c in plain if not unicodedata.combining(c)]
+    return "".join(letters).strip().casefold()`),
      ],
    },
  ],
  tour: {
    title: 'Search finds titles with accents',
    summary: 'A search without accents now also finds titles that have them.',
    parts: [
      {
        title: 'Accents no longer matter in a search',
        before: 'A search for "cafe" did not find "Café Stories".',
        now: 'The search ignores accents, in the title and in what the member types.',
        keyCode: { file: NORMALIZE, lines: { from: 5, to: 8 } },
        code: [{ file: NORMALIZE }],
        check: {
          kind: 'find-line',
          question: 'Which line takes the accents away?',
          code: { file: NORMALIZE, lines: { from: 5, to: 8 } },
          answer: 7,
          why: 'It keeps each letter and drops the marks that belong to it.',
        },
      },
    ],
    tryByHand: 'Search for "cafe" and for "café". Both must give the same books.',
  },
};

export const openingHours: DemoSource = {
  number: 45,
  title: 'docs: opening hours for the summer',
  description: 'The new hours start on 1 July.',
  author: { login: 'ada-example', name: 'Ada Bloom' },
  daysAgo: 4,
  isDraft: false,
  comments: 0,
  checks: 'running',
  files: [
    {
      path: HOURS,
      hunks: [
        hunk(6, `
 ## Summer
 
-The library is open from 9 to 18.
+From 1 July to 31 August the library is open from 8 to 14.
+
+On Saturdays it is closed. Use the return box at the door.`),
      ],
    },
  ],
  tour: {
    title: 'Shorter opening hours in the summer',
    summary: 'The library opens and closes earlier in July and August.',
    parts: [
      {
        title: 'The library closes at 14 in the summer',
        before: 'The library was open from 9 to 18.',
        now: 'In July and August it is open from 8 to 14, and closed on Saturdays.',
        keyCode: { file: HOURS, lines: { from: 8, to: 10 } },
        code: [{ file: HOURS }],
        check: {
          kind: 'quiz',
          question: 'It is a Saturday in July. How can a member return a book?',
          options: ['At the desk, until 14', 'In the box at the door', 'Only on Monday'],
          answer: 1,
          why: 'The desk is closed, but the return box is always there.',
        },
      },
    ],
    tryByHand: 'Compare the hours with the sign at the door.',
  },
};

export const covers: DemoSource = {
  number: 46,
  title: 'chore: move the book covers to their own folder',
  description: '',
  author: { login: 'jonas-example', name: 'Jonas Reed' },
  daysAgo: 3,
  isDraft: false,
  comments: 0,
  checks: null,
  files: ['atlas.png', 'garden.png', 'stars.png'].map((name) => ({
    path: `assets/covers/${name}`,
    hunks: [],
  })),
  tour: null,
};

export const events: DemoSource = {
  number: 48,
  title: 'feat(events): keep a waiting list for full events',
  description: 'Full events turned people away, also when somebody cancelled later.',
  author: { login: 'ada-example', name: 'Ada Bloom' },
  daysAgo: 0,
  isDraft: false,
  comments: 0,
  checks: 'running',
  files: [
    {
      path: EVENTS,
      hunks: [
        hunk(18, `
 export async function signUp(event: LibraryEvent, member: Member) {
-  if (event.guests.length >= event.seats) throw new Error('Event is full');
+  if (event.guests.length >= event.seats) {
+    return waitingList.add(event, member);
+  }
   return guests.add(event, member);
 }
+
+export async function cancel(event: LibraryEvent, member: Member) {
+  await guests.remove(event, member);
+  const next = await waitingList.takeFirst(event);
+  if (next) await guests.add(event, next);
+}`),
      ],
    },
  ],
  tour: {
    title: 'Full events have a waiting list',
    summary: 'Members can wait for a seat. The first one in line gets it when somebody cancels.',
    parts: [
      {
        title: 'A full event puts members on a waiting list',
        before: 'A full event refused every new member.',
        now: 'A member who comes too late goes on a waiting list.',
        keyCode: { file: EVENTS, lines: { from: 19, to: 21 } },
        code: [{ file: EVENTS }],
      },
      {
        title: 'A free seat goes to the first in line',
        now: 'When somebody cancels, the first member on the list gets the seat.',
        keyCode: { file: EVENTS, lines: { from: 25, to: 29 } },
        code: [{ file: EVENTS, lines: { from: 25, to: 29 } }],
        check: {
          kind: 'quiz',
          question: 'Three members wait and one guest cancels. Who gets the seat?',
          options: ['The one who waits longest', 'All three can choose', 'Nobody, until staff decide'],
          answer: 0,
          why: 'The code takes the first member from the list.',
        },
      },
    ],
    tryByHand: 'Fill an event, join the waiting list, then cancel one guest.',
  },
};
