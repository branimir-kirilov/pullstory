import type { PartOnPage } from '../src/tour-payload.ts';
import { element } from './dom.ts';
import { countOf, formatNumber } from './format.ts';
import { scopeNote } from './scope-note.ts';
import { hasComment, isDone, isGood, isSeen, type PartState } from './tour-state.ts';
import type { TourView } from './views.ts';

function progressOf(part: PartOnPage, state: PartState | undefined): string {
  const mark = isDone(part, state) ? '\u2713 ' : '';
  if (hasComment(state)) return `${mark}Commented`;
  if (mark) return `${mark}${isGood(state) ? 'Looks good' : 'Done'}`;
  return isSeen(state) ? 'Check left' : countOf(part.files.length, 'file');
}

export function mapView({ payload, state, actions }: TourView): Node[] {
  const { title, summary, pullRequest, codeLines, parts, scope } = payload;
  const note = scopeNote(scope);
  const { additions, deletions, changedFiles } = pullRequest;
  const done = parts.filter((part, index) => isDone(part, state.parts[index]));
  return [
    element('h1', {}, title),
    ...(summary ? [element('p', {}, summary)] : []),
    element(
      'p',
      { className: 'counts' },
      element('strong', { className: 'plus' }, `+${formatNumber(additions)}`),
      element('strong', { className: 'minus' }, `\u2212${formatNumber(deletions)}`),
      element(
        'span',
        {},
        element('strong', {}, formatNumber(changedFiles)),
        changedFiles === 1 ? ' file' : ' files',
      ),
    ),
    element(
      'p',
      { className: 'code-lines' },
      ...(note
        ? [note]
        : [
            element('strong', {}, formatNumber(codeLines)),
            ' of the added lines are code.',
          ]),
    ),
    ...(parts.length > 0
      ? [
          element(
            'p',
            { className: 'small progress' },
            element('strong', {}, `${done.length} of ${parts.length}`),
            ' parts done',
          ),
        ]
      : []),
    element(
      'ol',
      { className: 'parts' },
      ...parts.map((part, index) =>
        element(
          'li',
          {},
          element(
            'button',
            { type: 'button', onclick: () => actions.openPart(index) },
            element('span', {}, String(index + 1)),
            part.title,
            element(
              'em',
              { className: isDone(part, state.parts[index]) ? 'done' : '' },
              progressOf(part, state.parts[index]),
            ),
          ),
        ),
      ),
    ),
  ];
}
