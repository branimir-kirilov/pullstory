import { commentLine } from '../src/review.ts';
import type { PartOnPage, Snippet } from '../src/tour-payload.ts';
import { hasQuestion, type TourState } from './tour-state.ts';

export function placeOf(snippet: Snippet): string {
  const line = commentLine(snippet);
  return line === null ? snippet.file : `${snippet.file}:${line}`;
}

export const askedParts = ({ parts }: TourState): number[] =>
  parts.flatMap((part, index) => (hasQuestion(part) ? [index] : []));

export const reviewText = (
  parts: readonly PartOnPage[],
  state: TourState,
): string =>
  [
    ...(state.message.trim() ? [state.message.trim()] : []),
    ...askedParts(state).flatMap((index) => {
      const part = parts[index];
      const question = state.parts[index]?.question.trim();
      return part && question
        ? [`**${part.title}** (\`${placeOf(part.keyCode)}\`)\n${question}`]
        : [];
    }),
  ].join('\n\n');
