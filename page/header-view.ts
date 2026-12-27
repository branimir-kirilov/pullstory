import type { PullRequest } from '../src/types.ts';
import { element } from './dom.ts';
import { initials, timeAgo } from './format.ts';
import { icon } from './icons.ts';
import { themeButton } from './theme.ts';

export interface HeaderActions {
  goHome: () => void;
  openDescription: () => void;
}

export interface Header {
  node: HTMLElement;
  show: (position: string, isHome: boolean) => void;
}

const statusOf = ({ number, createdAt, state }: PullRequest): string => {
  const opened = `PR ${number}, opened ${timeAgo(new Date(createdAt), new Date())}`;
  return state === 'OPEN' ? opened : `${opened}, ${state.toLowerCase()}`;
};

export function createHeader(
  pullRequest: PullRequest,
  { goHome, openDescription }: HeaderActions,
): Header {
  const { author, url, createdAt } = pullRequest;
  const about = element(
    'button',
    {
      type: 'button',
      className: 'about',
      title: 'Read the description',
      onclick: openDescription,
    },
    element('span', { className: 'avatar', ariaHidden: 'true' }, initials(author.name)),
    element(
      'span',
      {},
      element('strong', {}, author.name),
      element('time', { dateTime: createdAt }, statusOf(pullRequest)),
    ),
  );
  const link = element(
    'a',
    {
      className: 'out',
      href: url,
      target: '_blank',
      rel: 'noopener noreferrer',
      title: 'Open on GitHub',
      ariaLabel: 'Open on GitHub',
    },
    icon('out'),
  );
  const place = element('span', { className: 'position', ariaLive: 'polite' });
  const home = element(
    'button',
    {
      type: 'button',
      className: 'icon',
      title: 'All parts',
      ariaLabel: 'All parts',
      onclick: goHome,
    },
    icon('home'),
  );
  return {
    node: element('header', { className: 'top' }, about, link, place, themeButton(), home),
    show: (position, isHome) => {
      place.textContent = position;
      home.hidden = isHome;
    },
  };
}
