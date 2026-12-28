import type { ListedPullRequest } from '../../src/github/review.ts';
import { Checks } from '../shared/checks.tsx';
import { OutsideLink, Tip } from '../shared/controls.tsx';
import { countOf, formatNumber, timeAgo } from '../shared/format.ts';
import { Icon } from '../shared/icons.tsx';
import { VERDICTS } from '../review/verdicts.ts';

const detailsOf = (item: ListedPullRequest): string =>
  [
    `${item.repository}#${item.number}`,
    item.author,
    `Opened ${timeAgo(new Date(item.createdAt), new Date())}`,
    ...(item.isDraft ? ['Draft'] : []),
  ].join(' \u2022 ');

interface RowProps {
  item: ListedPullRequest;
  isStarted: boolean;
  open: () => void;
}

function Status(props: RowProps) {
  const status = (): [kind: string, label: string] => {
    const { verdict } = props.item;
    if (verdict) return [verdict, VERDICTS[verdict].short];
    return props.isStarted ? ['started', 'Started'] : ['waiting', 'Not started'];
  };
  return <span class={`status ${status()[0]}`}>{status()[1]}</span>;
}

const Facts = (props: RowProps) => (
  <span class="facts">
    <Status {...props} />
    <Checks result={props.item.checks} />
    <span class="size">
      <span class="plus">{`+${formatNumber(props.item.additions)}`}</span>{' '}
      <span class="minus">{`\u2212${formatNumber(props.item.deletions)}`}</span>
    </span>
    <span class="comments" title={countOf(props.item.comments, 'comment')}>
      <Icon name="comment" />
      {props.item.comments}
    </span>
  </span>
);

export const PullRequestRow = (props: RowProps) => (
  <li>
    <button type="button" class="pull-request" onClick={() => props.open()}>
      <span class={`kind${props.item.isDraft ? ' draft' : ''}`}>
        <Icon name="pull-request" />
      </span>
      <span class="about-it">
        <strong>{props.item.title}</strong>
        <small>{detailsOf(props.item)}</small>
        <Facts {...props} />
      </span>
    </button>
    <OutsideLink
      class="to-github"
      href={props.item.url}
      label={`Open #${props.item.number} on GitHub`}
    >
      <Icon name="out" />
      <Tip text="Open on GitHub" />
    </OutsideLink>
  </li>
);
