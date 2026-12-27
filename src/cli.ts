#!/usr/bin/env node
import { writeFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';
import { cachePath, readCache, writeCache } from './cache.ts';
import { checkTour } from './check-tour.ts';
import { askClaude } from './claude.ts';
import { countAdded, parseDiff } from './diff.ts';
import { fetchDiff, fetchPullRequest, toGhArgument } from './github.ts';
import { printTour } from './print-tour.ts';
import { buildStoryInput, codeFiles } from './story-input.ts';
import { buildPayload } from './tour-payload.ts';
import { TOUR_PROMPT, TOUR_SCHEMA } from './tour-prompt.ts';

const USAGE = `Usage: pullstory <pull request number or link> [--model <name>] [--fresh] [--dry-run] [--save <file>]`;

const say = (text: string): void => void process.stderr.write(`${text}\n`);

const readArguments = () =>
  parseArgs({
    allowPositionals: true,
    options: {
      model: { type: 'string', default: 'sonnet' },
      fresh: { type: 'boolean', default: false },
      'dry-run': { type: 'boolean', default: false },
      save: { type: 'string' },
      help: { type: 'boolean', short: 'h', default: false },
    },
  });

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

async function main(): Promise<void> {
  const { values, positionals } = readArguments();
  const [reference] = positionals;
  if (values.help) return void process.stdout.write(`${USAGE}\n`);
  if (!reference || positionals.length > 1) throw new Error(USAGE);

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
    `PR ${pullRequest.number}: ${pullRequest.additions} added lines, ${codeLines} of them code. Sending ${Math.round(input.length / 1000)} KB of ${Math.round(diff.length / 1000)} KB.`,
  );
  if (values['dry-run']) return;

  const path = cachePath(
    TOUR_PROMPT,
    JSON.stringify(TOUR_SCHEMA),
    values.model,
    pullRequest.url,
    input,
  );
  const saved = values.fresh ? null : await readCache(path);
  const answer = saved ?? (await writeTour(input, values.model));
  if (!saved) await writeCache(path, answer);
  const checked = checkTour(answer, code);
  checked.problems.forEach(say);
  if (values.save) {
    const payload = buildPayload(pullRequest, checked, code);
    await writeFile(values.save, JSON.stringify(payload), { mode: 0o600 });
  }
  process.stdout.write(`${printTour(pullRequest, checked, code)}\n`);
  say(`Saved in ${path}`);
}

try {
  await main();
} catch (error) {
  say(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
