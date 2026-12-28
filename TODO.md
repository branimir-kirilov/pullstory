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
- [x] Checks: quiz, find the line
- [x] Five seconds to read before the buttons work, and Space or Enter to go on
- [x] Light and dark theme, code colors, description, link to GitHub, confetti
- [x] A banner when the pull request is already merged or closed
- [x] One command writes the tour and opens it on a local server

**The review**
- [x] "Looks good" or a comment per part, summed up on the last card, and a message
- [x] Post them to the pull request (tried on a real one)
- [x] Approve and request changes (tried only against a pretend GitHub)
- [x] Approve, Request changes and Comment buttons on the last card, each with a confirmation
- [x] Refuse both after new commits, and on an own or finished pull request

**The review list** (`pullstory` without a pull request)
- [x] Find the open pull requests that wait for my review
- [x] Show them as a list, with what is done and what is left
- [x] Write a tour when I open its pull request, not all at once
- [x] Go to the next one after a review

## Next

- [ ] Read a few new tours: is the Simplified Technical English good, and are the facts still right?
- [ ] Approve or request changes on a real pull request, from another account than the author's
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
  - [ ] A demo with a public pull request
  - [ ] License, README for users, check that the name is still free

## Small things

- [ ] Review a pull request without code, such as docs only, from the list
- [ ] Offer a new tour in the page when there are new commits
- [ ] Test on a real pull request: a comment on a part without a message
- [ ] Test on Windows and Linux
- [ ] A pull request that only deletes files
- [ ] Remember the chosen theme between runs

## Maybe later

- [ ] `--lock`: hard to leave until the review is done
- [ ] `--brainrot`: a moving game strip to keep attention
- [ ] History of earlier tours
