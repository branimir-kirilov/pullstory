import { commentLine } from '../src/review.ts';
import type { Snippet } from '../src/tour-payload.ts';
import { hasQuestion, type TourState } from './tour-state.ts';

export function placeOf(snippet: Snippet): string {
  const line = commentLine(snippet);
  return line === null ? snippet.file : `${snippet.file}:${line}`;
}

export const askedParts = ({ parts }: TourState): number[] =>
  parts.flatMap((part, index) => (hasQuestion(part) ? [index] : []));
