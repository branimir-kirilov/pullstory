# pullstory

Turn a pull request into a guided tour that you tap through.

Work in progress. For now it writes the tour and prints it as text. The page works in development only.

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
| `--save <file>` | Also saves the tour for the page |

The description and the changed code go to Claude through your own Claude Code. Nothing is posted to GitHub.

## The page

```sh
npm run dev
```

This shows a made-up pull request. To see a real one:

```sh
npm run story -- 123 --save /tmp/tour.json
PULLSTORY_TOUR=/tmp/tour.json npm run dev
```
