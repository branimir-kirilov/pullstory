import { Show } from 'solid-js';
import type { PullRequest } from '../../src/shared/types.ts';
import { IconButton, ListButton, OutsideLink } from '../shared/controls.tsx';
import { initials, timeAgo } from '../shared/format.ts';
import { Icon } from '../shared/icons.tsx';
import { ThemeButton } from '../shared/theme.tsx';

export type PullRequestFacts = Omit<PullRequest, 'description' | 'state' | 'headSha' | 'checks'>;

const statusOf = ({ number, createdAt }: PullRequestFacts): string =>
  `PR ${number}, opened ${timeAgo(new Date(createdAt), new Date())}`;

interface HeaderProps {
  pullRequest: PullRequestFacts;
  position?: string;
  openDescription: (() => void) | null;
  goHome?: (() => void) | null;
  goToList: (() => void) | null;
}

export function Header(props: HeaderProps) {
  const { pullRequest } = props;
  const { author, url, createdAt } = pullRequest;
  return (
    <header class="top">
      <button
        type="button"
        class="about"
        title="Read the description"
        disabled={!props.openDescription}
        onClick={() => props.openDescription?.()}
      >
        <span class="avatar" aria-hidden="true">
          {initials(author.name)}
        </span>
        <span>
          <strong>{author.name}</strong>
          <time dateTime={createdAt}>{statusOf(pullRequest)}</time>
        </span>
      </button>
      <OutsideLink class="out" href={url} title="Open on GitHub" label="Open on GitHub">
        <Icon name="out" />
      </OutsideLink>
      <span class="position" aria-live="polite">
        {props.position}
      </span>
      <ThemeButton />
      <Show when={props.goHome}>
        {(goHome) => (
          <IconButton name="home" label="All chapters" hotkey="h" onClick={() => goHome()()} />
        )}
      </Show>
      <Show when={props.goToList}>
        {(goToList) => <ListButton goToList={() => goToList()()} />}
      </Show>
    </header>
  );
}
