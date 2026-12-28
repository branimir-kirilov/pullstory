import { setTimeout as wait } from 'node:timers/promises';
import { createBoard } from '../github/waiting-board.ts';
import type { TourServerOptions } from '../server/server.ts';
import type { WaitingList } from '../shared/types.ts';
import { DEMO_READER, toDemoPull, type DemoPull } from './demo-pull.ts';
import { renewals } from './renewals.ts';
import { covers, events, openingHours, search } from './small-pulls.ts';

const PREVIEW_TIME = 600;
const TOUR_TIME = 4000;
const POST_TIME = 900;

export type Demo = Omit<TourServerOptions, 'page' | 'waiting'> & {
  waiting: NonNullable<TourServerOptions['waiting']>;
};

const listOf = (pulls: readonly DemoPull[]): WaitingList => ({
  account: {
    login: DEMO_READER,
    name: 'Rea Reader',
    email: 'rea@example.com',
  },
  avatarUrl: null,
  pullRequests: pulls.map(({ item }) => item),
});

export const demoPulls = (): DemoPull[] =>
  [renewals, openingHours, covers, search, events].map(toDemoPull);

export function createDemo(speed = 1): Demo {
  const pulls = demoPulls();
  const waiting = createBoard(listOf(pulls.slice(0, -1)), async () => listOf(pulls));
  const pullOf = (id: number): DemoPull => {
    const url = waiting.find(id)?.url;
    const pull = pulls.find(({ item }) => item.url === url);
    if (!pull) throw new Error('This pull request is not in the list.');
    return pull;
  };
  return {
    waiting,
    preview: async (id) => {
      await wait(PREVIEW_TIME / speed);
      return pullOf(id).preview;
    },
    open: async (id) => {
      const { payload } = pullOf(id);
      await wait((payload.parts.length > 0 ? TOUR_TIME : PREVIEW_TIME) / speed);
      return payload;
    },
    post: async ({ pullRequest }) => {
      await wait(POST_TIME / speed);
      return { url: pullRequest.url };
    },
  };
}
