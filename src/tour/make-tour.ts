import { cachePath, readCache, writeCache } from '../claude/cache.ts';
import { checkTour, type CheckedTour } from './check-tour.ts';
import { findUncovered } from './coverage.ts';
import { askClaude } from '../claude/claude.ts';
import { countAdded, parseDiff } from '../diff/diff.ts';
import { fetchDiff, fetchLogin, fetchPullRequest, toGhArgument } from '../github/github.ts';
import { say } from '../shared/say.ts';
import { chooseFiles, type StoryFiles } from '../diff/story-files.ts';
import { buildStoryInput } from './story-input.ts';
import { buildPayload, type TourPayload } from './tour-payload.ts';
import { TOUR_PROMPT, TOUR_SCHEMA } from './tour-prompt.ts';
import type { FileDiff, PullRequest } from '../shared/types.ts';

export interface TourOptions {
  model: string;
  fresh: boolean;
}

export interface Source {
  pullRequest: PullRequest;
  story: StoryFiles;
  input: string;
}

export interface MadeTour {
  checked: CheckedTour;
  payload: TourPayload;
}

export async function readSource(reference: string): Promise<Source> {
  const argument = toGhArgument(reference);
  const pullRequest = await fetchPullRequest(argument);
  const diff = await fetchDiff(argument);
  const files = parseDiff(diff);
  const story = chooseFiles(files);
  const input =
    story.scope === 'no-text' ? '' : buildStoryInput(pullRequest, story, files);
  const shownLines = story.files.reduce((sum, file) => sum + countAdded(file), 0);
  say(
    `PR ${pullRequest.number}: ${pullRequest.additions} added lines, ${shownLines} of them ${story.scope === 'code' ? 'code' : `for the tour (${story.scope})`}. The tour needs ${Math.round(input.length / 1000)} KB of its ${Math.round(diff.length / 1000)} KB.`,
  );
  return { pullRequest, story, input };
}

async function writeTour(
  number: number,
  input: string,
  model: string,
): Promise<unknown> {
  say(`PR ${number}: Claude (${model}) is reading the code...`);
  const { answer, models, usage } = await askClaude({
    prompt: TOUR_PROMPT,
    schema: TOUR_SCHEMA,
    input,
    model,
  });
  const count = (tokens: number): string => tokens.toLocaleString('en');
  say(
    `PR ${number}: ${count(usage.inputTokens)} tokens in, ${count(usage.outputTokens)} out. Model: ${models.join(', ') || model}.`,
  );
  return answer;
}

export const tourWithoutParts = (
  { title }: PullRequest,
  files: readonly FileDiff[],
): CheckedTour => ({
  tour: { title, summary: '', parts: [], tryByHand: '' },
  uncovered: findUncovered([], files),
  problems: [],
});

async function loadTour(
  { pullRequest, story, input }: Source,
  { model, fresh }: TourOptions,
): Promise<CheckedTour> {
  if (story.scope === 'no-text') {
    say(`PR ${pullRequest.number}: nothing to read. No tokens used.`);
    return tourWithoutParts(pullRequest, story.files);
  }
  const path = cachePath(
    TOUR_PROMPT,
    JSON.stringify(TOUR_SCHEMA),
    model,
    pullRequest.url,
    input,
  );
  const saved = fresh ? null : await readCache(path);
  if (saved) say(`PR ${pullRequest.number}: using the saved tour. No tokens used.`);
  const answer = saved ?? (await writeTour(pullRequest.number, input, model));
  const checked = checkTour(answer, story.files);
  if (!saved) await writeCache(path, answer);
  checked.problems.forEach(say);
  return checked;
}

export async function makeTour(
  source: Source,
  options: TourOptions,
): Promise<MadeTour> {
  const { pullRequest, story } = source;
  const reviewer = await fetchLogin(pullRequest);
  const checked = await loadTour(source, options);
  return { checked, payload: buildPayload(pullRequest, reviewer, checked, story) };
}
