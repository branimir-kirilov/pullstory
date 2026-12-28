# pullstory

Turn a pull request into a guided tour that you tap through.

Work in progress. It writes the tour and opens it in your browser. It can't post to GitHub yet.

## Needs

- Node 22.18 or newer
- [GitHub CLI](https://cli.github.com), logged in
- [Claude Code](https://claude.com/claude-code), logged in

## Use

```sh
npm install
npm run story -- 123
npm run story -- https://github.com/owner/repo/pull/123
```

A plain number uses the repository of the current folder.

| Option | What it does |
| --- | --- |
| `--model <name>` | The Claude model. Default: `sonnet` |
| `--fresh` | Writes the tour again, also when it is saved |
| `--dry-run` | Shows how much would be sent, and sends nothing |
| `--print` | Prints the tour as text and stops |
| `--save <file>` | Saves the tour for the development page and stops |
| `--no-open` | Prints the address and doesn't open the browser |

The description and the changed code go to Claude through your own Claude Code. Nothing is posted to GitHub.

The page runs only on your computer, at an address with a new secret for each run. Press Ctrl+C to stop it.

## Work on the page

```sh
npm run dev
```

This shows a made-up pull request. To see a real one:

```sh
npm run story -- 123 --save /tmp/tour.json
PULLSTORY_TOUR=/tmp/tour.json npm run dev
```
