import { createSignal, For, Show } from 'solid-js';
import type { Account } from '../../src/shared/types.ts';
import { Card, Stage } from '../shared/card.tsx';
import { OutsideLink, Tip } from '../shared/controls.tsx';
import { initials } from '../shared/format.ts';
import { Icon } from '../shared/icons.tsx';
import { PullRequestRow } from './pull-request-row.tsx';
import type { LastCheck, ReviewList } from './review-list.ts';
import type { ReviewQueue } from './review-queue.ts';
import { ThemeButton } from '../shared/theme.tsx';

const INBOX = 'https://github.com/pulls';

function Avatar(props: { name: string }) {
  const [isMissing, setIsMissing] = createSignal(false);
  return (
    <Show
      when={isMissing()}
      fallback={
        <img class="avatar" alt="" src="avatar" onError={() => setIsMissing(true)} />
      }
    >
      <span class="avatar" aria-hidden="true">
        {initials(props.name)}
      </span>
    </Show>
  );
}

function AccountCard(props: { account: Account }) {
  const { login, name, email } = props.account;
  const details = [...(name === login ? [] : [name]), ...(email ? [email] : [])];
  return (
    <div class="account">
      <Avatar name={name} />
      <div>
        <h1>{login}</h1>
        <Show when={details.length > 0}>
          <p>{details.join(' \u00b7 ')}</p>
        </Show>
      </div>
    </div>
  );
}

const Empty = () => (
  <div class="empty">
    <Icon name="inbox" />
    <strong>Nothing waits for your review</strong>
    <p>Leave this page open. New pull requests show up here by themselves.</p>
  </div>
);

interface SectionProps {
  title: string;
  items: ReviewQueue;
  list: ReviewList;
}

const Section = (props: SectionProps) => (
  <section>
    <h2>
      {props.title}
      <span class="count">{props.items.length}</span>
    </h2>
    <Show when={props.items.length > 0} fallback={<Empty />}>
      <ol class="pull-requests">
        <For each={props.items}>
          {(item) => (
            <PullRequestRow
              item={item}
              isStarted={props.list.isOpened(item.id)}
              open={() => props.list.open(item.id)}
            />
          )}
        </For>
      </ol>
    </Show>
  </section>
);

const checkText = ({ at, problem }: LastCheck): string =>
  problem
    ? `Could not check GitHub. ${problem}`
    : `Last checked at ${new Date(at).toLocaleTimeString([], { timeStyle: 'short' })}`;

export function ListView(props: { list: ReviewList }) {
  const waiting = () => props.list.queue().filter(({ verdict }) => !verdict);
  const reviewed = () => props.list.queue().filter(({ verdict }) => verdict);
  const count = (): string => (waiting().length ? `(${waiting().length}) ` : '');
  return (
    <Card step="list" title={`${count()}Waiting for your review`}>
      <header class="top">
        <AccountCard account={props.list.account} />
        <OutsideLink class="icon inbox" href={INBOX} label="GitHub inbox" hotkey="i">
          <Icon name="inbox" />
          <Tip text="GitHub inbox" hotkey="i" />
        </OutsideLink>
        <ThemeButton />
      </header>
      <Stage>
        <Section title="Needs your review" items={waiting()} list={props.list} />
        <Show when={reviewed().length > 0}>
          <Section title="Reviewed now" items={reviewed()} list={props.list} />
        </Show>
      </Stage>
      <p class="last-check">{checkText(props.list.lastCheck())}</p>
    </Card>
  );
}
