import type { Card, PullRequest, Story } from './types.ts';

function detailsOf(card: Card): string[] {
  if (card.type === 'show') {
    return [
      ...(card.change ? [`${card.change.before} -> ${card.change.after}`] : []),
      ...(card.note ? [card.note] : []),
    ];
  }
  if (card.type === 'guess') {
    return [
      ...card.options.map((option, index) => `${index + 1}) ${option}`),
      `Answer: ${card.options[card.answer]}. ${card.why}`,
    ];
  }
  if (card.type === 'decide') {
    return ['Is this what you want?', `Comment title: ${card.commentTitle}`];
  }
  return [];
}

function printCard(card: Card, index: number): string {
  const refs = card.type === 'end' ? [] : card.refs;
  return [
    `${index + 1}. ${card.type.toUpperCase()}`,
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
