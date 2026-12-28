#!/usr/bin/env node
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { postReview } from './github.ts';
import { makeTour, readSource, type TourOptions } from './make-tour.ts';
import { openBrowser } from './open-browser.ts';
import { printTour } from './print-tour.ts';
import { reasonOf, say } from './say.ts';
import { readPage, startServer, type TourServerOptions } from './server.ts';
import { fetchWaiting } from './waiting.ts';

const USAGE = `Usage: pullstory [pull request number or link] [options]

Without a pull request it lists the ones that wait for your review.

  --model <name>  The Claude model. Default: sonnet
  --fresh         Write the tour again, also when it is saved
  --dry-run       Show how much would be sent, and send nothing
  --print         Print the tour as text and stop
  --save <file>   Save the tour for the development page and stop
  --no-open       Don't open the browser`;

const PAGE_FOLDER = fileURLToPath(new URL('../dist/page', import.meta.url));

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

async function showPage(
  options: Omit<TourServerOptions, 'post'>,
  opensBrowser: boolean,
): Promise<void> {
  const { url } = await startServer({
    ...options,
    post: ({ pullRequest }, review) => postReview(pullRequest, review),
  });
  process.stdout.write(`${url}\n`);
  say('Press Ctrl+C to stop.');
  if (!opensBrowser) return;
  await openBrowser(url).catch((error: unknown) =>
    say(`Open the address yourself: ${reasonOf(error)}`),
  );
}

async function showList(options: TourOptions, opensBrowser: boolean): Promise<void> {
  const page = await readPage(PAGE_FOLDER);
  const waiting = await fetchWaiting();
  const { account, pullRequests } = waiting;
  say(`Signed in to GitHub as ${account.login}.`);
  if (pullRequests.length === 0) return say('No pull request waits for your review.');
  const open = async (index: number) => {
    const item = pullRequests[index];
    if (!item) throw new Error('This pull request is not in the list.');
    const { payload } = await makeTour(await readSource(item.url), options);
    return payload;
  };
  await showPage({ page, waiting, open }, opensBrowser);
}

async function main(): Promise<void> {
  const { values, positionals } = readArguments();
  const [reference] = positionals;
  const isTextOnly = values.print || Boolean(values.save) || values['dry-run'];
  if (values.help) return void process.stdout.write(`${USAGE}\n`);
  if (positionals.length > 1 || (!reference && isTextOnly)) throw new Error(USAGE);
  if (!reference) return showList(values, !values['no-open']);

  const page = isTextOnly ? null : await readPage(PAGE_FOLDER);
  const source = await readSource(reference);
  if (values['dry-run']) return;

  const { checked, payload } = await makeTour(source, values);
  if (values.save) {
    await writeFile(values.save, JSON.stringify(payload), { mode: 0o600 });
  }
  if (values.print) {
    process.stdout.write(`${printTour(source.pullRequest, checked, source.code)}\n`);
  }
  if (page) {
    await showPage(
      { page, waiting: null, open: async () => payload },
      !values['no-open'],
    );
  }
}

try {
  await main();
} catch (error) {
  say(reasonOf(error));
  process.exitCode = 1;
}
