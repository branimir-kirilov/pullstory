import type { ListedPullRequest } from '../src/review.ts';
import { element } from './dom.ts';
import { readableTitle } from './format.ts';
import { newRoot } from './screen.ts';

interface OpeningActions {
  goToList: () => void;
  tryAgain: () => void;
}

const backButton = (goToList: () => void): HTMLElement =>
  element('nav', {}, element('button', { type: 'button', onclick: goToList }, 'All PRs'));

function screenOf(content: readonly Node[], goToList: () => void): HTMLElement {
  const root = newRoot('opening');
  root.append(
    element('div', { className: 'stage' }, element('div', {}, ...content)),
    backButton(goToList),
  );
  return root;
}

export const openingScreen = (
  { title }: ListedPullRequest,
  { goToList }: OpeningActions,
): HTMLElement =>
  screenOf(
    [
      element('h2', {}, readableTitle(title)),
      element('p', { role: 'status', className: 'busy' }, 'Preparing your tour...'),
      element(
        'p',
        { className: 'small' },
        'The first time, Claude reads the code. That can take a minute for a big PR.',
      ),
    ],
    goToList,
  );

export const failedScreen = (
  { title, url }: ListedPullRequest,
  reason: string,
  { goToList, tryAgain }: OpeningActions,
): HTMLElement =>
  screenOf(
    [
      element('h2', {}, readableTitle(title)),
      element('p', { role: 'alert' }, `No tour for this one. ${reason}`),
      element(
        'div',
        { className: 'actions' },
        element(
          'button',
          { type: 'button', className: 'button', onclick: tryAgain },
          'Try again',
        ),
        element(
          'a',
          {
            className: 'button primary',
            href: url,
            target: '_blank',
            rel: 'noopener noreferrer',
          },
          'Open on GitHub',
        ),
      ),
    ],
    goToList,
  );
