# To do

Last updated: 2026-12-28. The reasons, ideas and lessons are in `docs/plan.md`.

## Done

**Read the pull request**
- [x] Get the title, description, author, dates and diff with `gh`
- [x] Leave out tests, docs and generated files, to save tokens

**Write the tour**
- [x] One Claude Code call, with a prompt and a strict schema
- [x] Check the answer: files, lines and answers must exist, and broken pieces are dropped
- [x] List the code files that the tour doesn't cover
- [x] A tour for a pull request with only documents or tests. Without any new text, show the files and go to the review
- [x] Save the tour, so that a second run is free
- [x] Try it on a small, a medium and a big pull request

**The page**
- [x] Map of the chapters, with sizes and progress
- [x] Progress bars at the top that open their chapter
- [x] A card per chapter: before, now, the key code, all the code
- [x] Checks: quiz, find the line
- [x] Three seconds to read before the buttons work, and Space or Enter to go on, C to comment, and a legend of the keys
- [x] Light and dark theme, code colors, description, link to GitHub, confetti
- [x] A banner when the pull request is already merged or closed
- [x] One command writes the tour and opens it on a local server

**The review**
- [x] "Looks good" or a comment per chapter, summed up on the last card, and a message
- [x] Post them to the pull request (tried on a real one)
- [x] Approve and request changes (tried only against a pretend GitHub)
- [x] Approve, Request changes and Comment buttons on the last card, each with a confirmation
- [x] Refuse both after new commits, and on an own or finished pull request

**The review list** (`pullstory` without a pull request)
- [x] Find the open pull requests that wait for my review
- [x] Show them as a list, with what is done and what is left
- [x] Write a tour when I open its pull request, not all at once
- [x] Go to the next one after a review
- [x] Refresh by itself, with an empty state when nothing waits
- [x] Show what GitHub knows at once, and a placeholder for the chapters while Claude reads

## Next

- [ ] Read a few new tours: is the Simplified Technical English good, and are the facts still right?
- [ ] Approve or request changes on a real pull request, from another account than the author's
- [ ] Handle new commits in the page: say that the tour is old and offer a new one. Now the review is refused with "Run pullstory again"
- [ ] Risk score for each pull request, shown on the first page
  - [ ] From the files it touches: payments, login and permissions, database changes, settings, code that many files use
  - [ ] From other facts: size, no changed tests, failed checks, age, how often these files changed or broke before
  - [ ] Calculate it without Claude, so that the list stays free. Always show the reasons next to the score
  - [ ] Never call a pull request safe: a low score only means that no known risk was found
- [ ] Prompt: let "before" tell the problem that people had
- [ ] Prompt: easier code on the card
- [ ] Other providers than Claude Code, Codex first
  - [ ] One common shape for a provider: prompt, schema and input go in; answer, model and tokens come out
  - [ ] Move the Claude Code call behind it
  - [ ] Add Codex, through the reader's own `codex` login, without tools and without their own setup
  - [ ] `--provider <name>`, with a default model for each provider
  - [ ] Without the option, use the one that is installed. Say what to install when there is none
  - [ ] Keep the saved tours of each provider apart
  - [ ] Compare the tours of both on the same pull requests
- [ ] Publish to npm
  - [x] `--demo`: the whole flow with made-up pull requests, without GitHub or Claude
  - [ ] Record it as a GIF for the README, and put it at a public address
  - [ ] Size audit of the package: what is in it and what is big, both as a download and on disk. The code colors for each language are the likely part
  - [ ] If it is too big, compare ways to shrink it: fewer languages, one theme for each mode, a lighter highlighter
  - [x] License, README for users, licenses of the packages in the page
  - [x] Empty `dist` before each build
  - [ ] When the owner says so: remove `"private": true`, check the name again, look at the content of the package, publish

## Small things

- [ ] Test on a real pull request: a comment on a chapter without a message
- [ ] Test on Windows and Linux
- [ ] Remember the chosen theme between runs

## Maybe later

- [ ] Review from a phone: an app, or a tunnel to the page on the computer. Think about safety first, because the page can send reviews
- [ ] `--lock`: hard to leave until the review is done
- [ ] `--brainrot`: a moving game strip to keep attention
- [ ] History of earlier tours
