import { isChoosable } from '../src/choosable.ts';
import type { Snippet } from '../src/tour-payload.ts';
import type { DiffLine } from '../src/types.ts';
import { element } from './dom.ts';
import { colorLines, type ColoredText } from './highlight.ts';
import { afterReading } from './reading.ts';

export interface LineChoice {
  answer: number;
  pick: number | null;
  choose: (line: number) => void;
}

interface CodeOptions {
  shortName?: boolean;
  choice?: LineChoice;
}

const indentOf = (text: string): number => /^\s*/.exec(text)?.[0].length ?? 0;

const commonIndent = (lines: readonly DiffLine[]): number =>
  Math.min(
    ...lines.filter(({ text }) => text.trim()).map(({ text }) => indentOf(text)),
  );

function withoutIndent(lines: readonly DiffLine[]): DiffLine[] {
  const indent = commonIndent(lines);
  return Number.isFinite(indent)
    ? lines.map((line) => ({ ...line, text: line.text.slice(indent) }))
    : [...lines];
}

function codeOf({ text }: DiffLine): HTMLElement {
  const hang = indentOf(text) + 2;
  const code = element('code', {}, text);
  code.style.paddingLeft = `${hang}ch`;
  code.style.textIndent = `-${hang}ch`;
  return code;
}

const colorNode = ({ text, light, dark }: ColoredText): HTMLElement => {
  const node = element('span', {}, text);
  if (light && dark) node.style.color = `light-dark(${light}, ${dark})`;
  return node;
};

function rowOf(line: DiffLine, code: HTMLElement, choice?: LineChoice): HTMLElement {
  const { kind, newLine } = line;
  const number = element('span', { className: 'number' }, String(newLine ?? ''));
  const className = `row ${kind}`;
  if (!choice || newLine === null || !isChoosable(line)) {
    return element('span', { className }, number, code);
  }
  const { answer, pick, choose } = choice;
  const row = element(
    'button',
    {
      type: 'button',
      className,
      disabled: pick !== null,
      onclick: () => choose(newLine),
    },
    number,
    code,
  );
  if (pick !== null && newLine === answer) row.dataset.result = 'right';
  else if (newLine === pick) row.dataset.result = 'wrong';
  return afterReading(row);
}

async function paint(
  file: string,
  codes: ReadonlyMap<DiffLine, HTMLElement>,
): Promise<void> {
  const colors = await colorLines(file, [...codes.keys()]);
  for (const [line, parts] of colors) {
    codes.get(line)?.replaceChildren(...parts.map(colorNode));
  }
}

export function codeView(
  { file, line, blocks }: Snippet,
  { shortName = false, choice }: CodeOptions = {},
): HTMLElement {
  const shown = blocks.map(withoutIndent);
  const codes = new Map(shown.flat().map((item) => [item, codeOf(item)] as const));
  paint(file, codes).catch(reportError);
  const rows = shown.flatMap((block, index) => [
    ...(index > 0 ? [element('span', { className: 'gap' }, '...')] : []),
    ...block.map((item) => rowOf(item, codes.get(item) ?? codeOf(item), choice)),
  ]);
  return element(
    'figure',
    {},
    element(
      'figcaption',
      { title: file },
      element('span', {}, shortName ? (file.split('/').at(-1) ?? file) : file),
      element('span', {}, line === null ? '' : `line ${line}`),
    ),
    element('pre', {}, ...rows),
  );
}
