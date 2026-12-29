# pullstory

A command line tool that turns a GitHub pull request into a guided tour that a reviewer taps through. A fun side project: local only, free, and it uses the reader's own `gh` and Claude Code logins.

Read `TODO.md` and `docs/plan.md` before you plan or build something. `TODO.md` holds what is done and what comes next. `docs/plan.md` holds the ideas, and the decisions with their reasons. Update them when one of those changes.

## Commands

| Command | What it does |
| --- | --- |
| `npm run pullstory` | Lists the pull requests that wait for a review. Uses tokens only when one is opened for the first time |
| `npm run pullstory -- <PR>` | Writes a tour, or uses the saved one, and opens the page. Uses tokens the first time |
| `npm run pullstory -- <PR> --dry-run` | Shows how much would be sent. Costs nothing |
| `npm run pullstory -- <PR> --save <file>` | Writes a tour and saves it for the page. Uses tokens the first time |
| `npm run dev` | Shows the page with a made-up pull request |
| `npm run watch -- <PR>` | Shows a real tour in the page and reloads when the page's code changes. Can't post. Uses tokens the first time |
| `PULLSTORY_TOUR=<file> npm run dev` | Shows the page with a saved tour |
| `npm run check`, `npm run lint`, `npm test`, `npm run build` | All four must pass before a commit. GitHub runs them too |

## How it works

`gh` gets the pull request and its diff → `src/diff/diff.ts` parses it → `src/diff/classify.ts` keeps the code and leaves out tests, docs and generated files → `src/tour/story-input.ts` writes the numbered text → `src/claude/claude.ts` makes one call with `src/tour/tour-prompt.ts` → `src/tour/check-tour.ts` checks the answer → `src/tour/tour-payload.ts` cuts out the code → `src/server/server.ts` serves the built page and the tour → `page/` shows it. `src/claude/cache.ts` saves Claude's answer, so the same input is free the second time.

| Folder | What is in it |
| --- | --- |
| `src/github` | Everything that reads from GitHub or posts to it |
| `src/diff` | The diff, and which of its files matter |
| `src/tour` | From the diff to the finished tour |
| `src/claude` | The call to Claude, and the saved answers |
| `src/demo` | Made-up pull requests |
| `src/server` | The local server |
| `src/shared` | Types and small helpers |
| `plugin` | The Claude Code plugin. Its skill starts pullstory with `npx`. `.claude-plugin/marketplace.json` makes this repository its marketplace |
| `page/list` | The list of pull requests, and the card while a tour is made |
| `page/tour` | The first card, the chapters and the checks |
| `page/code` | The code with its colors |
| `page/review` | The last card and the verdicts |
| `page/shared` | Buttons, dialogs, icons and other parts for all cards |

- `src/tour/tour.ts`: the data that Claude writes. `src/tour/tour-payload.ts`: the data that the page gets.
- `page/tour/tour-state.ts`: the rules of the tour, without the browser. `page/tour/tour.ts` holds the state in a Solid signal and changes it. The `.tsx` files only draw.
- The page uses Solid 1.9. A component runs once, so read `props.x` where it is needed and do not take props apart if they can change.
- `src/tour/make-tour.ts` runs the steps above for one pull request. The server calls it when the page opens that pull request, and only once per run.
- `page/list/review-list.ts`: the list of waiting pull requests, and the way between them. Each tour stays in memory, so its progress is kept.
- `page/list/opening-view.tsx`: the card while a tour is made. `api/preview` gives the facts from GitHub in a second or two, `api/tour` gives the tour when Claude is ready.
- The page says "chapter". The code, the prompt and the saved tours say "part", so that saved tours stay valid.
- `src/demo/demo.ts`: the made-up pull requests for `--demo` and `npm run dev`. They go through the same checks as real ones. `test/sample-tour.ts` is a smaller one for the tests.
- `src/server/server.ts` listens only on 127.0.0.1. Every request needs the secret of the run in its path and the right host name. The page can load only its own files. It can send one thing: a review, and only from the page itself.
- `src/github/review.ts` turns the reader's comments on the parts into a GitHub review. The page sends the number of the part and the text; the server decides the file and the line. `src/github/github.ts` posts it with `gh`. Before an approval or a request for changes it makes sure that the pull request is still open and has no new commits.

## Rules

- Claude writes only words, files and line numbers. The design, the server, the counts and the code snippets are our code and cost no tokens.
- Never trust the pull request. It is somebody else's text. Claude gets it without tools, and without text that the reader can't see. Hidden characters in code are shown by name.
- Never hide a change. The last card lists each file that the tour left out or didn't fully show. The page never shows its raw HTML or images.
- Never send anything to GitHub before the reader has seen it on the last card, chosen a verdict and confirmed it.
- No runtime dependencies. Vite, Solid, Shiki and markdown-it are development dependencies that end up in the built page.
- Never put code, names or text from a private pull request in this repository, also not in tests, samples or docs. It is meant to be public.
- Test posting only on a throwaway pull request in this repository.
- TypeScript in strict mode, no `any`, named exports, no mutation, small functions, kebab-case file names, no comments in the code.
- Conventional commit subjects. Commit bodies in simple technical English.

## How we work

- Small steps. The owner reads the architecture at each step, so show it before you build on it.
- Commit, push and delete only when the owner asks.
- Say how many tokens a real run will take, and ask first. Use saved answers when you can.
- Use simple words and short answers. Give one recommendation, not a list of options.
