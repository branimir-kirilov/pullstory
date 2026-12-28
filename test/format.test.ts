import assert from 'node:assert/strict';
import { test } from 'node:test';
import { initials, readableTitle, timeAgo } from '../page/shared/format.ts';

const now = new Date('2026-01-10T12:00:00Z');
const ago = (date: string): string => timeAgo(new Date(date), now);

test('says how long ago something was', () => {
  assert.equal(ago('2026-01-10T11:59:50Z'), '1 minute ago');
  assert.equal(ago('2026-01-10T09:30:00Z'), '2 hours ago');
  assert.equal(ago('2026-01-08T11:00:00Z'), '2 days ago');
  assert.equal(ago('2026-01-10T12:05:00Z'), '1 minute ago');
});

test('takes the kind and the ticket out of a title', () => {
  assert.equal(readableTitle('feat(loans): renew a book (LIB-7)'), 'Renew a book');
  assert.equal(readableTitle('[LIB-7] - Renew a book'), 'Renew a book');
  assert.equal(readableTitle('Production release'), 'Production release');
  assert.equal(readableTitle('fix:'), 'fix:');
});

test('makes initials from any name', () => {
  assert.equal(initials('Mira Anne Stone'), 'MA');
  assert.equal(initials('mira'), 'M');
});
