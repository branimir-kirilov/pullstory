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
- [x] Save the tour, so that a second run is free
- [x] Try it on a small, a medium and a big pull request

**The page**
- [x] Map of the parts, with sizes and progress
- [x] A card per part: before, now, the key code, all the code
- [x] Checks: quiz, find the line, tap to reveal
- [x] Light and dark theme, code colors, description, link to GitHub, confetti
- [x] One command writes the tour and opens it on a local server

**The review**
- [x] Questions per part, and a message
- [x] Post them to the pull request (tried on a real one)
- [x] Approve and request changes (tried only against a pretend GitHub)
- [x] Approve, Request changes and Comment buttons on the last card, each with a confirmation
- [x] Refuse both after new commits, and on an own or finished pull request

## Next

- [ ] Approve or request changes on a real pull request, from another account than the author's
- [ ] Review list: `pullstory` without a pull request
  - [ ] Find the open pull requests that wait for my review
  - [ ] Show them as a list, with what is done and what is left
  - [ ] Write a tour when I open its pull request, not all at once
  - [ ] Go to the next one after a review
- [ ] Prompt: let "before" tell the problem that people had
- [ ] Prompt: easier code on the card
- [ ] Publish to npm
  - [ ] A demo with a public pull request
  - [ ] License, README for users, check that the name is still free

## Small things

- [ ] Test on a real pull request: a question without a message
- [ ] Test on Windows and Linux
- [ ] A pull request that only deletes files
- [ ] Remember the chosen theme between runs

## Maybe later

- [ ] `--lock`: hard to leave until the review is done
- [ ] `--brainrot`: a moving game strip to keep attention
- [ ] Other agents than Claude Code
- [ ] History of earlier tours
