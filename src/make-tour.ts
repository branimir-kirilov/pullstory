import { cachePath, readCache, writeCache } from './cache.ts';
import { checkTour, type CheckedTour } from './check-tour.ts';
import { askClaude } from './claude.ts';
import { countAdded, parseDiff } from './diff.ts';
import { fetchDiff, fetchLogin, fetchPullRequest, toGhArgument } from './github.ts';
import { say } from './say.ts';
import { buildStoryInput, codeFiles } from './story-input.ts';
import { buildPayload, type TourPayload } from './tour-payload.ts';
import { TOUR_PROMPT, TOUR_SCHEMA } from './tour-prompt.ts';
import type { FileDiff, PullRequest } from './types.ts';

export interface TourOptions {
  model: string;
  fresh: boolean;
}

export interface Source {
  pullRequest: PullRequest;
  code: FileDiff[];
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
  const code = codeFiles(files);
  const input = buildStoryInput(pullRequest, files);
  const codeLines = code.reduce((sum, file) => sum + countAdded(file), 0);
  say(
    `PR ${pullRequest.number}: ${pullRequest.additions} added lines, ${codeLines} of them code. The tour needs ${Math.round(input.length / 1000)} KB of its ${Math.round(diff.length / 1000)} KB.`,
  );
  return { pullRequest, code, input };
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

async function loadTour(
  { pullRequest, code, input }: Source,
  { model, fresh }: TourOptions,
): Promise<CheckedTour> {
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
  if (!saved) await writeCache(path, answer);
  const checked = checkTour(answer, code);
  checked.problems.forEach(say);
  return checked;
}

export async function makeTour(
  source: Source,
  options: TourOptions,
): Promise<MadeTour> {
  const { pullRequest, code } = source;
  const reviewer = await fetchLogin(pullRequest);
  const checked = await loadTour(source, options);
  return { checked, payload: buildPayload(pullRequest, reviewer, checked, code) };
}
