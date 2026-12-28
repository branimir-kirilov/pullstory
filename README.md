# pullstory

Turn a GitHub pull request into a guided tour, then review it from your browser.

Big pull requests are hard to read file by file. pullstory splits one into short chapters. Each chapter tells what changed for the people who use the product, and shows the code that matters. Small questions check that you understood it. At the end you approve, request changes or comment.

```sh
npx pullstory
```

This lists the pull requests that wait for your review. To open one directly:

```sh
npx pullstory 123
npx pullstory https://github.com/owner/repo/pull/123
```

A plain number uses the repository of the current folder.

To try it first, without GitHub or Claude:

```sh
npx pullstory --demo
```

## You need

- Node 22.18 or newer
- [GitHub CLI](https://cli.github.com), logged in with `gh auth login`
- [Claude Code](https://claude.com/claude-code), logged in

## What it does with your data

- pullstory has no server and no account. The page runs on your computer, at an address with a new secret for each run.
- The description and the changed code go to Claude, through your own Claude Code. This counts toward your Claude usage. A tour is saved on your computer, so the same pull request is free the second time.
- Nothing goes to GitHub before you choose a verdict on the last card and confirm it. The review comes from your own `gh` account.
- If the pull request got new commits, you can't approve it or request changes from the old tour. Run pullstory again.

## Keys

| Key | What it does |
| --- | --- |
| ← → | Move between the cards |
| Space, Enter | Looks good, or go on |
| C | Write a comment |
| 1, 2, 3 | Answer a question |
| A, R, C | On the last card: approve, request changes or comment. You confirm before it is sent |
| Esc | Leave the comment, or cancel the review |

## Options

| Option | What it does |
| --- | --- |
| `--model <name>` | The Claude model. Default: `sonnet` |
| `--fresh` | Writes the tour again, also when it is saved |
| `--dry-run` | Shows how much would be sent, and sends nothing |
| `--print` | Prints the tour as text and stops |
| `--save <file>` | Saves the tour data to a file and stops |
| `--demo` | Shows made-up pull requests. Nothing goes to GitHub or Claude |
| `--no-open` | Prints the address and doesn't open the browser |

`--dry-run`, `--print` and `--save` need a pull request.

## Your email in the list

The list shows your GitHub account. To show your email too, let the GitHub CLI read it:

```sh
gh auth refresh --hostname github.com --scopes user:email
```

## License

MIT. The page contains other open source packages. Their licenses are in `dist/page/third-party-licenses.md`.
