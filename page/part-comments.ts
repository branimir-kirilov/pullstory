import { commentLine } from '../src/review.ts';
import type { Snippet } from '../src/tour-payload.ts';
import { countOf } from './format.ts';
import { hasComment, isGood, type TourState } from './tour-state.ts';

export function placeOf(snippet: Snippet): string {
  const line = commentLine(snippet);
  return line === null ? snippet.file : `${snippet.file}:${line}`;
}

export const commentedParts = ({ parts }: TourState): number[] =>
  parts.flatMap((part, index) => (hasComment(part) ? [index] : []));

export function opinionOf(state: TourState): string {
  const total = state.parts.length;
  const good = state.parts.filter(isGood).length;
  const commented = commentedParts(state).length;
  return [
    `${good} of ${countOf(total, 'chapter')} ${good === 1 ? 'looks' : 'look'} good`,
    ...(commented ? [`${commented} ${commented === 1 ? 'has' : 'have'} a comment`] : []),
  ].join(', ');
}
