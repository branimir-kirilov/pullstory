# Plan

Last updated: 2026-12-28

## Done

- Reads a pull request by number or link, with the title, description, author, dates and diff.
- Writes a tour with one Claude Code call and saves the answer.
- Checks the answer: files and lines must exist, a part must show changed code, and a check must have a usable answer. Broken pieces are dropped and reported. Files that no part covers are listed.
- The page: map of the parts, a card per part, checks, questions, a finish card and a review step.
- Posting: one review with a message and a comment on the code line of each question. The review step shows what is posted, where, and from which account. Tried on a real test pull request, with a message and a question. Not tried: a question without a message.
- One command writes the tour and opens the page on a small local server. Only on this computer, with a secret per run.
- Light and dark theme that follows the system, code colors, the description as Markdown, a link to GitHub, confetti.

## Next, in this order

1. Prompt: let "before" use the problem from the description. For a small fix it told what the code did, not what people noticed, because every claim must come from the code.
2. Prompt: easier code on the card. Some cards still show code that is hard to match with the text.
3. Approving from the page, with a message.
4. The review list, see below.
5. Publishing to npm, with a demo of a public pull request. The name `pullstory` was free on 2026-12-26.

Not tested yet: the "Copy review" button. The chosen theme is forgotten between runs, because the browser keeps it per port and each run gets another port. Not handled yet: a pull request that only deletes whole files, because a card needs a line number in the new file.

## The review list (the owner's idea)

`pullstory` without a pull request gathers all open ones that wait for the reader's review and shows them as a todo list. The reader goes through them in one sitting, and approves and writes a message after each one.

Suggested, not decided:
- Find them with `gh search prs --review-requested=@me --state=open`. No tokens.
- Write a tour when its pull request is opened, or one ahead, never all at once.
- The review step shows the message, the questions, and the choice between approve, comment and request changes.
- Approve only the commit that the tour was made from. When there are new commits, say so and offer a new tour.

## Ideas for later

- `--lock`: hard to leave until the review is done. There is always a visible way out.
- `--brainrot`: a moving game strip to keep attention. Our own endless runner, no footage or assets of existing games. It stops when the reader has to think.
- Reward finishing, opening the code and asking questions. Never reward speed or approving.
- Other agents than Claude Code, saved history, swiping between pull requests.

## Decisions and why

- **A guided tour, not a story.** Cards about invented people ("Anna books a court") were fun but too abstract. The tour has to be usable and lead through the pull request.
- **A part is a change in behavior,** with its code from all files. Not a file, folder or layer.
- **The description is only context.** The tour doesn't judge whether it is complete.
- **It is not a bug finder.** It never calls a change safe, correct or good.
- **No skip button.** "Next" appears after the reader responded: got it, asked, or answered.
- **"What changed? Tap to see"** is only on parts without a check, and never on two in a row. No timers.
- **Wrong answers are red, right ones green,** with the words "Your answer" and "Right answer".
- **Home icon** at the top right leads to the map. The GitHub arrow is at the end of the status line.
- **Initials instead of a photo,** so that the page loads nothing from outside.
- **Vite only for development and the build.** Readers get the built files from our own small server.

## What we learned about the prompt

- A strict schema for each kind of answer matters: 4 of the first 10 stories failed because one field was missing.
- Results differ between runs. A good question can be there once and gone the next time.
- Without a limit on facts, "now" gets dense. Without a push, Claude writes only quizzes.
- A quiz once asked what the card had just told. The prompt now says to compare the check with the card first.
- A card once showed old code as if it was new. The prompt now says that the deciding line must be added or removed.
- Line ranges often cross a gap in the diff. That is fine, the page shows "...".
- Size: a big pull request with about 1,200 added lines of code took 47k tokens in and 7k to 10k out, and about 50 seconds. A medium one with about 630 lines took 25k in and 5k out. A fix of 12 lines took 5k in and 0.5k out.
- Sonnet was good enough. The answers to the checks were compared with the code by hand, and all were right.
