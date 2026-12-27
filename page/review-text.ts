import type { PartOnPage, Snippet } from '../src/tour-payload.ts';
import { hasQuestion, type TourState } from './tour-state.ts';

export const placeOf = ({ file, line }: Snippet): string =>
  line === null ? file : `${file}:${line}`;

export const askedParts = ({ parts }: TourState): number[] =>
  parts.flatMap((part, index) => (hasQuestion(part) ? [index] : []));

export const reviewText = (
  parts: readonly PartOnPage[],
  state: TourState,
): string =>
  askedParts(state)
    .flatMap((index) => {
      const part = parts[index];
      const question = state.parts[index]?.question.trim();
      return part && question
        ? [`**${part.title}** (\`${placeOf(part.keyCode)}\`)\n${question}`]
        : [];
    })
    .join('\n\n');
