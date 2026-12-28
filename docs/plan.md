# Plan

Last updated: 2026-12-28

What is done and what comes next is in `TODO.md`.

## The review list (the owner's idea)

`pullstory` without a pull request gathers all open ones that wait for the reader's review and shows them as a todo list, the oldest first. The reader goes through them in one sitting.

- One GraphQL call through `gh` finds them, with their size, checks and number of comments. It costs no tokens.
- The rows look like GitHub's own, because reviewers know them. They are in the same card as the tour, so that nothing jumps between the two.
- A tour is written only when its pull request is opened, never all at once.
- Going back to the list keeps the progress in each tour until the page is closed.
- GitHub takes a pull request off the list after the review, so the next run starts without it.
- The page asks GitHub again every minute, also in the background, and at once when the reader comes back to it. The title of the tab shows how many wait. It costs no tokens. Without a pull request the page stays open and waits.
- When a review is requested again after a review, the pull request comes back as a new row with a new tour.

## Ideas for later

- `--lock`: hard to leave until the review is done. There is always a visible way out.
- `--brainrot`: a moving game strip to keep attention. Our own endless runner, no footage or assets of existing games. It stops when the reader has to think.
- Reward finishing, opening the code and commenting. Never reward speed or approving.
- Saved history, swiping between pull requests.

## Decisions and why

- **A guided tour, not a story.** Cards about invented people ("Anna books a court") were fun but too abstract. The tour has to be usable and lead through the pull request.
- **The first card shows the pull request's own title,** not Claude's. It is there from the start, and nothing in the top of the card changes when the chapters arrive.
- **A chapter is a change in behavior,** with its code from all files. Not a file, folder or layer.
- **The description is only context.** The tour doesn't judge whether it is complete.
- **It is not a bug finder.** It never calls a change safe, correct or good.
- **No skip button.** "Next" appears after the reader responded: looks good, commented, or answered.
- **"Looks good" on a chapter, not "Approve".** GitHub can only approve the whole pull request. The last card counts the chapters that look good, and that count is not sent.
- **Find the line: every line of code can be tapped,** old and new, except comments and brackets. When only new lines could be tapped, there was sometimes one, and it gave the answer away. A check with fewer than three choices is dropped.
- **Three seconds to read.** "Looks good" and the answers of a check work only after 3 seconds, the first time. They look normal; an early click shakes the button and shows the time left on it. A comment is possible at once. Space and Enter go on when there is only one way forward. The number keys answer a quiz. C opens the comment, and never removes a text. In the comment, Enter saves it and goes on, Shift and Enter start a new line, and Esc or Cancel goes back. It asks first when the text changed. On the last card A, R and C open the question for a verdict, and never send it. The bottom of the card shows only the keys that work now.
- **A comment is also possible after a check,** because the reader may not agree with the answer. It is the same comment as the one on the chapter.
- **The tour uses ASD-STE100 Simplified Technical English.** Short sentences, active voice, one word for one thing.
- **Every pull request opens.** Documents and tests get a tour only when there is no code, to save tokens. When there is no new text at all, such as in a rename, the page shows the files and goes to the review without Claude.
- **Nothing is hidden behind a tap.** "What changed? Tap to see" was one more click and taught nothing.
- **Wrong answers are red, right ones green,** with the words "Your answer" and "Right answer".
- **The review is on the last card,** with a button for each verdict. A separate "Check my review" window was unclear. Each button asks to confirm in place, and says where the review goes, from which account, and how many files the tour did not show.
- **Requesting changes needs a message.** The author has to know what to change.
- **Confetti only after an approval was sent.** Not at the end of the tour, and not for a comment or a request for changes.
- **Home icon** at the top right leads to the map. The GitHub arrow is at the end of the status line.
- **The page loads nothing from outside.** The tool gets the reader's own avatar and serves it itself. The authors have initials.
- **Solid for the page.** Hand-written DOM code had to redraw each card and care for focus and scroll. Solid adds about 9 KB to the download. It is version 1.9, because 2.0 was only a few weeks old.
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
