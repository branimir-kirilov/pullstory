import type { ListedPullRequest, ReviewListing, Verdict } from './review.ts';
import type { WaitingList, WaitingPullRequest } from '../shared/types.ts';

interface Entry extends ListedPullRequest {
  isGone: boolean;
}

export interface WaitingBoard {
  list: () => ReviewListing;
  refresh: () => Promise<ReviewListing>;
  find: (id: number) => ListedPullRequest | undefined;
  remember: (id: number, verdict: Verdict) => void;
}

function mergeEntries(
  known: readonly Entry[],
  latest: readonly WaitingPullRequest[],
): Entry[] {
  const isSame = ({ url, verdict, isGone }: Entry, item: WaitingPullRequest) =>
    url === item.url && !(verdict && isGone);
  const nextId = Math.max(-1, ...known.map(({ id }) => id)) + 1;
  const present = latest.map((item, index): Entry => {
    const entry = known.find((candidate) => isSame(candidate, item));
    return {
      ...item,
      id: entry?.id ?? nextId + index,
      verdict: entry?.verdict ?? null,
      isGone: false,
    };
  });
  const ids = new Set(present.map(({ id }) => id));
  const gone = known
    .filter(({ id }) => !ids.has(id))
    .map((entry) => ({ ...entry, isGone: true }));
  return [...present, ...gone];
}

const listedOf = ({ isGone: _, ...item }: Entry): ListedPullRequest => item;

export function createBoard(
  first: WaitingList,
  fetchLatest: () => Promise<WaitingList>,
): WaitingBoard {
  const { account } = first;
  let entries = mergeEntries([], first.pullRequests);
  let refreshing: Promise<void> | null = null;

  const update = async (): Promise<void> => {
    const latest = await fetchLatest();
    if (latest.account.login !== account.login) {
      throw new Error(
        `The GitHub CLI uses ${latest.account.login} now. Start pullstory again.`,
      );
    }
    entries = mergeEntries(entries, latest.pullRequests);
  };
  const list = (): ReviewListing => ({
    account,
    pullRequests: entries
      .filter(({ isGone, verdict }) => !isGone || verdict)
      .map(listedOf),
  });
  return {
    list,
    refresh: async () => {
      refreshing ??= update().finally(() => {
        refreshing = null;
      });
      await refreshing;
      return list();
    },
    find: (id) => entries.find((entry) => entry.id === id),
    remember: (id, verdict) => {
      entries = entries.map((entry) =>
        entry.id === id ? { ...entry, verdict } : entry,
      );
    },
  };
}
