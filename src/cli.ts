#!/usr/bin/env node
import { parseArgs } from 'node:util';
import { cachePath, readCache, writeCache } from './cache.ts';
import { askClaude } from './claude.ts';
import { countAdded, parseDiff } from './diff.ts';
import { fetchDiff, fetchPullRequest, toGhArgument } from './github.ts';
import { printStory } from './print-story.ts';
import { PROMPT, STORY_SCHEMA } from './prompt.ts';
import { buildStoryInput, codeFiles } from './story-input.ts';
import { checkStory } from './validate.ts';

const USAGE = `Usage: pullstory <pull request number or link> [--model <name>] [--fresh] [--dry-run]`;

const say = (text: string): void => void process.stderr.write(`${text}\n`);

const readArguments = () =>
  parseArgs({
    allowPositionals: true,
    options: {
      model: { type: 'string', default: 'sonnet' },
      fresh: { type: 'boolean', default: false },
      'dry-run': { type: 'boolean', default: false },
      help: { type: 'boolean', short: 'h', default: false },
    },
  });

async function writeCards(input: string, model: string): Promise<unknown> {
  say('Claude is reading the code...');
  const { story, usage } = await askClaude(input, model);
  say(`Tokens: ${usage.inputTokens} in, ${usage.outputTokens} out.`);
  return story;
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
  const input = buildStoryInput(pullRequest, files);
  const codeLines = codeFiles(files).reduce((sum, file) => sum + countAdded(file), 0);
  say(
    `PR ${pullRequest.number}: ${pullRequest.additions} added lines, ${codeLines} of them code. Sending ${Math.round(input.length / 1000)} KB of ${Math.round(diff.length / 1000)} KB.`,
  );
  if (values['dry-run']) return;

  const path = cachePath(PROMPT, JSON.stringify(STORY_SCHEMA), values.model, pullRequest.url, input);
  const saved = values.fresh ? null : await readCache(path);
  const answer = saved ?? (await writeCards(input, values.model));
  if (!saved) await writeCache(path, answer);
  const { story, problems } = checkStory(answer, codeFiles(files));
  problems.forEach(say);
  process.stdout.write(`${printStory(pullRequest, story)}\n`);
  say(`Saved in ${path}`);
}

try {
  await main();
} catch (error) {
  say(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
