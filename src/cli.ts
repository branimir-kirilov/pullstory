#!/usr/bin/env node
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { AVATAR, fetchAvatar } from './github/avatar.ts';
import { fetchEmail } from './github/email.ts';
import { createDemo } from './demo/demo.ts';
import { postReview } from './github/github.ts';
import { makeTour, readSource, type TourOptions } from './tour/make-tour.ts';
import { openBrowser } from './shared/open-browser.ts';
import { openOnce } from './server/open-once.ts';
import { printTour } from './tour/print-tour.ts';
import { markHidden } from './shared/hidden-text.ts';
import { reasonOf } from './shared/reason.ts';
import { say } from './shared/say.ts';
import { readPage, startServer, type TourServerOptions } from './server/server.ts';
import { buildPreview } from './tour/tour-payload.ts';
import { fetchWaiting } from './github/waiting.ts';
import { createBoard } from './github/waiting-board.ts';

const USAGE = `Usage: pullstory [pull request number or link] [options]

Without a pull request it lists the ones that wait for your review.

  --model <name>  The Claude model. Default: sonnet
  --fresh         Write the tour again, also when it is saved
  --dry-run       Show how much would be sent, and send nothing
  --print         Print the tour as text and stop
  --save <file>   Save the tour for the development page and stop
  --no-open       Don't open the browser
  --demo          Try it with made-up pull requests, without GitHub or Claude`;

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
      demo: { type: 'boolean', default: false },
      help: { type: 'boolean', short: 'h', default: false },
    },
  });

const post: TourServerOptions['post'] = ({ pullRequest }, review) =>
  postReview(pullRequest, review);

async function showPage(
  options: TourServerOptions,
  opensBrowser: boolean,
): Promise<void> {
  const { url } = await startServer(options);
  process.stdout.write(`${url}\n`);
  say('Press Ctrl+C to stop.');
  if (!opensBrowser) return;
  await openBrowser(url).catch((error: unknown) =>
    say(`Open the address yourself: ${reasonOf(error)}`),
  );
}

async function showList(options: TourOptions, opensBrowser: boolean): Promise<void> {
  const files = await readPage(PAGE_FOLDER);
  const [first, email] = await Promise.all([fetchWaiting(), fetchEmail()]);
  const account = { ...first.account, ...(email && { email }) };
  const waiting = createBoard({ ...first, account }, fetchWaiting);
  const count = first.pullRequests.length;
  say(`Signed in to GitHub as ${account.login}. Waiting for your review: ${count}.`);
  if (first.unreadable) {
    say(`GitHub did not let us read ${first.unreadable} more. Look at them on GitHub.`);
  }
  const avatar = await fetchAvatar(first.avatarUrl);
  const page = avatar ? new Map([...files, [AVATAR, avatar]]) : files;
  const sourceOf = openOnce(async (id) => {
    const item = waiting.find(id);
    if (!item) throw new Error('This pull request is not in the list.');
    return readSource(item.url);
  });
  const preview = async (id: number) => {
    const { pullRequest, story } = await sourceOf(id);
    return buildPreview(pullRequest, story);
  };
  const open = async (id: number) =>
    (await makeTour(await sourceOf(id), options)).payload;
  await showPage({ page, waiting, preview, open, post }, opensBrowser);
}

async function showDemo(opensBrowser: boolean): Promise<void> {
  const page = await readPage(PAGE_FOLDER);
  say('This is a demo with made-up pull requests. Nothing goes to GitHub or Claude.');
  await showPage({ page, ...createDemo() }, opensBrowser);
}

async function main(): Promise<void> {
  const { values, positionals } = readArguments();
  const [reference] = positionals;
  const isTextOnly = values.print || Boolean(values.save) || values['dry-run'];
  if (values.help) return void process.stdout.write(`${USAGE}\n`);
  if (values.demo && (reference || isTextOnly)) throw new Error(USAGE);
  if (values.demo) return showDemo(!values['no-open']);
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
    process.stdout.write(`${markHidden(printTour(source.pullRequest, checked, source.story))}\n`);
  }
  if (page) {
    await showPage(
      {
        page,
        waiting: null,
        preview: async () => buildPreview(source.pullRequest, source.story),
        open: async () => payload,
        post,
      },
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
