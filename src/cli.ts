#!/usr/bin/env node
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { cachePath, readCache, writeCache } from './cache.ts';
import { checkTour, type CheckedTour } from './check-tour.ts';
import { askClaude } from './claude.ts';
import { countAdded, parseDiff } from './diff.ts';
import {
  fetchDiff,
  fetchLogin,
  fetchPullRequest,
  postReview,
  toGhArgument,
} from './github.ts';
import { openBrowser } from './open-browser.ts';
import { printTour } from './print-tour.ts';
import { readPage, startServer, type Page } from './server.ts';
import { buildStoryInput, codeFiles } from './story-input.ts';
import { buildPayload, type TourPayload } from './tour-payload.ts';
import { TOUR_PROMPT, TOUR_SCHEMA } from './tour-prompt.ts';
import type { FileDiff, PullRequest } from './types.ts';

const USAGE = `Usage: pullstory <pull request number or link> [options]

  --model <name>  The Claude model. Default: sonnet
  --fresh         Write the tour again, also when it is saved
  --dry-run       Show how much would be sent, and send nothing
  --print         Print the tour as text and stop
  --save <file>   Save the tour for the development page and stop
  --no-open       Don't open the browser`;

const PAGE_FOLDER = fileURLToPath(new URL('../dist/page', import.meta.url));

interface Source {
  pullRequest: PullRequest;
  code: FileDiff[];
  input: string;
}

const say = (text: string): void => void process.stderr.write(`${text}\n`);

const reasonOf = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

const readArguments = () =>
  parseArgs({
    allowPositionals: true,
    options: {
      model: { type: 'string', default: 'sonnet' },
      fresh: { type: 'boolean', default: false },
      'dry-run': { type: 'boolean', default: false },
      print: { type: 'boolean', default: false },
      save: { type: 'string' },
      'no-open': { type: 'boolean', default: false },
      help: { type: 'boolean', short: 'h', default: false },
    },
  });

async function readSource(reference: string): Promise<Source> {
  const argument = toGhArgument(reference);
  const [pullRequest, diff] = await Promise.all([
    fetchPullRequest(argument),
    fetchDiff(argument),
  ]);
  const files = parseDiff(diff);
  const code = codeFiles(files);
  const input = buildStoryInput(pullRequest, files);
  const codeLines = code.reduce((sum, file) => sum + countAdded(file), 0);
  say(
    `PR ${pullRequest.number}: ${pullRequest.additions} added lines, ${codeLines} of them code. The tour needs ${Math.round(input.length / 1000)} KB of its ${Math.round(diff.length / 1000)} KB.`,
  );
  return { pullRequest, code, input };
}

async function writeTour(input: string, model: string): Promise<unknown> {
  say('Claude is reading the code...');
  const { answer, usage } = await askClaude({
    prompt: TOUR_PROMPT,
    schema: TOUR_SCHEMA,
    input,
    model,
  });
  say(`Tokens: ${usage.inputTokens} in, ${usage.outputTokens} out.`);
  return answer;
}

async function loadTour(
  { pullRequest, code, input }: Source,
  { model, fresh }: { model: string; fresh: boolean },
): Promise<CheckedTour> {
  const path = cachePath(
    TOUR_PROMPT,
    JSON.stringify(TOUR_SCHEMA),
    model,
    pullRequest.url,
    input,
  );
  const saved = fresh ? null : await readCache(path);
  if (saved) say('Using the saved tour. Nothing is sent to Claude.');
  const answer = saved ?? (await writeTour(input, model));
  if (!saved) await writeCache(path, answer);
  const checked = checkTour(answer, code);
  checked.problems.forEach(say);
  return checked;
}

async function showTour(
  page: Page,
  payload: TourPayload,
  opensBrowser: boolean,
): Promise<void> {
  const { url } = await startServer({
    page,
    payload,
    post: (review) => postReview(payload.pullRequest, review),
  });
  process.stdout.write(`${url}\n`);
  say('Press Ctrl+C to stop.');
  if (!opensBrowser) return;
  await openBrowser(url).catch((error: unknown) =>
    say(`Open the address yourself: ${reasonOf(error)}`),
  );
}

async function main(): Promise<void> {
  const { values, positionals } = readArguments();
  const [reference] = positionals;
  if (values.help) return void process.stdout.write(`${USAGE}\n`);
  if (!reference || positionals.length > 1) throw new Error(USAGE);

  const showsPage = !values.print && !values.save && !values['dry-run'];
  const page = showsPage ? await readPage(PAGE_FOLDER) : null;
  const source = await readSource(reference);
  if (values['dry-run']) return;

  const { pullRequest, code } = source;
  const reviewer = await fetchLogin(pullRequest);
  const checked = await loadTour(source, values);
  const payload = buildPayload(pullRequest, reviewer, checked, code);
  if (values.save) {
    await writeFile(values.save, JSON.stringify(payload), { mode: 0o600 });
  }
  if (values.print) {
    process.stdout.write(`${printTour(pullRequest, checked, code)}\n`);
  }
  if (page) await showTour(page, payload, !values['no-open']);
}

try {
  await main();
} catch (error) {
  say(reasonOf(error));
  process.exitCode = 1;
}
