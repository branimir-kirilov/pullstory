import { createSignal, For, Show } from 'solid-js';
import { isChoosable } from '../../src/diff/choosable.ts';
import type { Snippet } from '../../src/tour/tour-payload.ts';
import type { DiffLine } from '../../src/shared/types.ts';
import { colorLines, type ColoredText } from './highlight.ts';
import { ReadingButton, resultOf } from '../tour/reading-button.tsx';
import type { Tour } from '../tour/tour.ts';

interface LineChoice {
  tour: Tour;
  answer: number;
  pick: number | null;
  choose: (line: number) => void;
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

const colorOf = ({ light, dark }: ColoredText): string | undefined =>
  light && dark ? `light-dark(${light}, ${dark})` : undefined;

interface LineProps {
  line: DiffLine;
  colors: ColoredText[] | undefined;
}

function LineText(props: LineProps) {
  const hang = indentOf(props.line.text) + 2;
  return (
    <>
      <span class="number">{props.line.newLine ?? ''}</span>
      <code style={{ 'padding-left': `${hang}ch`, 'text-indent': `-${hang}ch` }}>
        <Show when={props.colors} fallback={props.line.text}>
          {(colors) => (
            <For each={colors()}>
              {(part) => <span style={{ color: colorOf(part) }}>{part.text}</span>}
            </For>
          )}
        </Show>
      </code>
    </>
  );
}

function Line(props: LineProps & { choice?: LineChoice }) {
  const { kind, newLine } = props.line;
  if (!props.choice || newLine === null || !isChoosable(props.line)) {
    return (
      <span class={`row ${kind}`}>
        <LineText {...props} />
      </span>
    );
  }
  const { tour, answer, choose } = props.choice;
  const pick = (): number | null => props.choice?.pick ?? null;
  return (
    <ReadingButton
      tour={tour}
      class={`row ${kind}`}
      disabled={pick() !== null}
      result={resultOf(newLine, answer, pick())}
      onClick={() => choose(newLine)}
    >
      <LineText {...props} />
    </ReadingButton>
  );
}

interface CodeViewProps {
  snippet: Snippet;
  shortName?: boolean;
  choice?: LineChoice;
}

export function CodeView(props: CodeViewProps) {
  const { file, line, blocks } = props.snippet;
  const shown = blocks.map(withoutIndent);
  const [colors, setColors] = createSignal<ReadonlyMap<DiffLine, ColoredText[]>>(
    new Map(),
  );
  colorLines(file, shown.flat())
    .then((colored) => setColors(colored))
    .catch(reportError);
  return (
    <figure>
      <figcaption title={file}>
        <span>{props.shortName ? file.split('/').at(-1) : file}</span>
        <span>{line === null ? '' : `line ${line}`}</span>
      </figcaption>
      <pre>
        <For each={shown}>
          {(block, index) => (
            <>
              <Show when={index() > 0}>
                <span class="gap">...</span>
              </Show>
              <For each={block}>
                {(item) => (
                  <Line line={item} colors={colors().get(item)} choice={props.choice} />
                )}
              </For>
            </>
          )}
        </For>
      </pre>
    </figure>
  );
}
