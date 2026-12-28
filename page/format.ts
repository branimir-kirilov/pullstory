const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const WEEK = 7 * 24 * HOUR;
const DAY = 24 * HOUR;

const KIND = /^\w+(\([^)]*\))?!?:\s*/;
const TICKET_IN_FRONT = /^\[[A-Z]+-\d+\]\s*(-\s*)?/;
const TICKET_AT_END = /\s*\([A-Z]+-\d+\)$/;

export const countOf = (amount: number, unit: string): string =>
  `${amount} ${unit}${amount === 1 ? '' : 's'}`;

const count = (amount: number, unit: string): string =>
  `${countOf(amount, unit)} ago`;

export function timeAgo(date: Date, now: Date): string {
  const passed = Math.max(MINUTE, now.getTime() - date.getTime());
  if (passed < HOUR) return count(Math.floor(passed / MINUTE), 'minute');
  if (passed < DAY) return count(Math.floor(passed / HOUR), 'hour');
  if (passed < WEEK) return count(Math.floor(passed / DAY), 'day');
  return count(Math.floor(passed / WEEK), 'week');
}

export function readableTitle(title: string): string {
  const short = title
    .replace(TICKET_IN_FRONT, '')
    .replace(KIND, '')
    .replace(TICKET_AT_END, '');
  return short ? short.charAt(0).toUpperCase() + short.slice(1) : title;
}

export const initials = (name: string): string =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join('');

export const formatNumber = (value: number): string =>
  value.toLocaleString('en');
