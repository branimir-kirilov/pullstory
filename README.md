# pullstory

Turn a pull request into a guided tour that you tap through.

Work in progress. It writes the tour, opens it in your browser, and sends your review to the pull request.

## Needs

- Node 22.18 or newer
- [GitHub CLI](https://cli.github.com), logged in
- [Claude Code](https://claude.com/claude-code), logged in

## Use

```sh
npm install
npm run pullstory
npm run pullstory -- 123
npm run pullstory -- https://github.com/owner/repo/pull/123
```

Without a pull request, it lists the open ones that wait for your review. Open one to get its tour, review it, and go on to the next. Claude reads a pull request only when you open it.

A plain number uses the repository of the current folder.

| Option | What it does |
| --- | --- |
| `--model <name>` | The Claude model. Default: `sonnet` |
| `--fresh` | Writes the tour again, also when it is saved |
| `--dry-run` | Shows how much would be sent, and sends nothing |
| `--print` | Prints the tour as text and stops |
| `--save <file>` | Saves the tour for the development page and stops |
| `--no-open` | Prints the address and doesn't open the browser |

The description and the changed code go to Claude through your own Claude Code.

At the end you see your comments and your message. The last card has three buttons: Approve, Request changes and Comment. Each one asks you to confirm before anything goes to GitHub, from your own `gh` account.

You can't approve or request changes when the pull request got new commits after the tour was made. Run pullstory again to see them.

The page runs only on your computer, at an address with a new secret for each run. Press Ctrl+C to stop it.

The list shows your GitHub account. To show your email too, let the GitHub CLI read it:

```sh
gh auth refresh --hostname github.com --scopes user:email
```

## Work on the page

```sh
npm run dev
```

This shows a made-up pull request. To see a real one:

```sh
npm run watch -- https://github.com/owner/repo/pull/123
```

Both reload when you change the page, and neither can post to GitHub.
