import type { Card, PullRequest, Story } from './types.ts';

function detailsOf(card: Card): string[] {
  if (card.type === 'show') {
    return [
      ...(card.before ? [`${card.before} -> ${card.after}`] : []),
      ...(card.note ? [card.note] : []),
    ];
  }
  if (card.type === 'guess') {
    return [
      ...card.options.map((option, index) => `${index + 1}) ${option}`),
      `Answer: ${card.options[card.answer]}. ${card.why}`,
    ];
  }
  return card.type === 'decide' ? [`In short: ${card.short}`] : [];
}

function printCard(card: Card, index: number): string {
  const source = card.type === 'end' ? '' : ` (${card.source})`;
  const refs = card.type === 'end' ? [] : card.refs;
  return [
    `${index + 1}. ${card.type.toUpperCase()}${source}`,
    `   ${card.text}`,
    ...detailsOf(card).map((line) => `   ${line}`),
    ...refs.map(({ file, line }) => `   > ${file}:${line}`),
  ].join('\n');
}

export function printStory(
  { number, title, author }: PullRequest,
  { cards, leftOut }: Story,
): string {
  return [
    `PR ${number} by ${author.name}: ${title}`,
    ...cards.map(printCard),
    `Left out:\n${leftOut.map((line) => `   - ${line}`).join('\n') || '   nothing'}`,
  ].join('\n\n');
}
