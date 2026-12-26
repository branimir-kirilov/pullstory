# pullstory

Turn a pull request into a short story that you tap through.

Work in progress. For now it writes the cards and prints them as text.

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
| `--fresh` | Writes the cards again, also when they are saved |
| `--dry-run` | Shows how much would be sent, and sends nothing |

The description and the changed code go to Claude through your own Claude Code. Nothing is posted to GitHub.
