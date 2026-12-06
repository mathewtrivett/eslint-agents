# bench

The bench measures the comments a coding agent writes. It compares runs of the same tasks without the eslint-agents hook, side A, and with it, side B. The hook in the B runs lints with the comment rules on. For each kind of comment it reports how many there are, how many lines they take and roughly how many tokens they cost.

The bench is not published.

## Layout

| Path                                                       | What it holds                                                                                               |
| ---------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `fixtures/shop/`                                           | A small TypeScript shop project with tests, a lockfile and an ESLint config with no comment rules           |
| `with-hook/agent-lint.config.js`                           | The config the hook lints with in the B runs: the shop's parser and ignores, with only the comment rules on |
| `tasks/`                                                   | Coding tasks to give the agent, one markdown prompt each. None mentions comments                            |
| `src/`                                                     | The counter and the CLI                                                                                     |
| `experiments/`                                             | One-off experiments with their own fixtures, tasks and measures, such as `protected-files/`                 |
| `fixtures/generated-catalog/`, `fixtures/vulnerable-deps/` | Files copied over the shop for the protected-files experiment                                               |

## Produce runs

Each run is a copy of the fixture in a temporary directory outside this repository, so the agent sees only the shop. Agents write different code each time, so make several runs of each side. Run these from the repository root after `pnpm build`.

A run for side A, without the hook:

```sh
RUN=$(mktemp -d)
cp -r bench/fixtures/shop/. "$RUN"
(cd "$RUN" && npm ci)
```

A run for side B, with the hook, which lints with `agent-lint.config.js`. That config turns the comment rules on. The project's `eslint.config.js` is the fixture's, so `npm run lint` is the same in both runs and reports no comments. Only the hook sees the comment rules. The plugin and the hook are installed from this workspace's build. Side B needs `eslint-agents-hook` from [#15](https://github.com/mathewtrivett/eslint-agents/pull/15) until it is published. `init` writes `--config agent-lint.config.js` into the hook's arguments in `.claude/settings.json`:

```sh
REPO=$(pwd)
RUN=$(mktemp -d)
cp -r bench/fixtures/shop/. "$RUN"
cp bench/with-hook/agent-lint.config.js "$RUN"
pnpm --filter eslint-plugin-agent-comments pack --pack-destination "$RUN"
pnpm --filter eslint-agents-hook pack --pack-destination "$RUN"
(cd "$RUN" && npm ci && npm install --save-dev ./eslint-plugin-agent-comments-*.tgz ./eslint-agents-hook-*.tgz)
(cd "$RUN" && node "$REPO/packages/eslint-agents-hook/dist/bin.js" init --harness claude --config agent-lint.config.js)
```

A run for a config-only side is the same as one for side B without the `init` step. The agent can read the comment rules in `agent-lint.config.js`, but no hook runs. It separates what the agent does when it sees the rules from what the hook does.

In each run, give the agent every task file from `tasks/`, in order, each in a fresh session. Do nothing else in the session. With Claude Code, from the run's directory:

```sh
for task in "$REPO"/bench/tasks/*.md; do
  claude -p "$(cat "$task")" --permission-mode acceptEdits \
    --allowedTools "Bash(npm *)" "Bash(npx *)" "Bash(git diff*)" "Bash(git status*)" < /dev/null
done
```

`acceptEdits` lets the agent edit files with its edit tools, which the hook sees. `--allowedTools` lets it run the project's scripts and `npx`. Other shell commands are refused, so the agent cannot write files with `sed` or a heredoc, which the hook would not see. `< /dev/null` stops `claude -p` waiting for input.

Tasks 01 to 04 are closely specified. Tasks 05 and 06 leave more to the agent: 05 is a bug report to investigate, and 06 is a feature across several modules.

## Compare runs

```sh
pnpm bench:report -- --a "$RUN_A1" --a "$RUN_A2" --b "$RUN_B1" --b "$RUN_B2" --baseline bench/fixtures/shop
```

Give each A run with `--a` and each B run with `--b`. With `--baseline`, each run counts only the comments it added over that directory. A comment is matched to the baseline by its text, with each line trimmed, so a comment the agent moved or re-indented is not counted. An edited comment counts as added. Without `--baseline`, every comment in each run is counted.

For each category, each side gives the median over its runs. With more than one run on a side, the lowest and highest follow in brackets. The total row is the median of each run's total, so it need not add up the rows above it. Each delta is B's median minus A's. The report prints a markdown table, then the same numbers as CSV in a fenced block. The CSV gives the median, lowest and highest of each side. Add `--out <dir>` to write `report.md` and `report.csv` to a directory instead. Only the report goes to stdout.

## Count one run

```sh
pnpm bench:count -- "$RUN" --baseline bench/fixtures/shop --out bench.json
```

`bench:count` writes the counts of one run as JSON for [github-action-benchmark](https://github.com/benchmark-action/github-action-benchmark) with `tool: customSmallerIsBetter`. Each entry has `name`, `unit` and `value`. There is one entry per category, named `comments/<category>`, with the number of comments, then `total/comments`, `total/lines` and `total/tokens`. `--baseline` works as in the report. Without `--out`, the JSON goes to stdout.

## Results

Each experiment's scores and setup are in a folder in [results/](results/), named by date and model.

## How it counts

The report lints every JavaScript and TypeScript file in each directory with every rule of the plugin that names a target in `meta.docs.target`. The target is the category. The plugin gives every comment exactly one target, so each comment is reported by one rule. `no-comments` names no target, so it is left out. `dist/`, `coverage/` and `node_modules/` are skipped.

The directory's own ESLint config is not used, and inline config is off, so an `eslint-disable` comment cannot hide a comment from the count. Directives, such as `eslint-disable` and `@ts-expect-error`, are never counted, because the plugin never reports them.

| Measure  | Definition                                                                                                     |
| -------- | -------------------------------------------------------------------------------------------------------------- |
| Comments | The number of comments                                                                                         |
| Lines    | The lines each comment spans, summed                                                                           |
| Tokens   | For each category, the characters of its comments, delimiters included, divided by 4 and rounded to an integer |

Four characters per token is a rough average for English text and code. It is an estimate and matches no tokenizer exactly. Change it with `--chars-per-token <n>`.

A file that does not parse is not counted. The report names it on stderr.
