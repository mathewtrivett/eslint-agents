# bench

The bench measures the comments a coding agent writes. It compares two runs of the same tasks, for example one without the agent-comments hook and one with it. For each kind of comment it reports how many there are, how many lines they take and roughly how many tokens they cost.

The bench is not published.

## Layout

| Path             | What it holds                                                                                     |
| ---------------- | ------------------------------------------------------------------------------------------------- |
| `fixtures/shop/` | A small TypeScript shop project with tests and its own `eslint.config.js` that uses the plugin    |
| `tasks/`         | Coding tasks to give the agent, one markdown prompt each. Each one completes in one agent session |
| `src/`           | The report                                                                                        |
| `runs/`          | Your runs. Git, ESLint and Prettier ignore it                                                     |

## Produce two runs

Copy the fixture twice and install each copy. The fixture installs the published `eslint-plugin-agent-comments` from npm, and the report counts with the plugin in this workspace, so the two can be different versions.

```sh
mkdir -p bench/runs
cp -r bench/fixtures/shop bench/runs/without-hook
cp -r bench/fixtures/shop bench/runs/with-hook
(cd bench/runs/without-hook && npm install)
(cd bench/runs/with-hook && npm install)
```

Install the hook in one copy. The hook is the `agent-comments-hook` package in `packages/agent-comments-hook`:

```sh
(cd bench/runs/with-hook && npx agent-comments-hook init --harness claude)
```

Start an agent session in each copy. Give it the same task file from `tasks/`, pasted as the prompt. Do nothing else in the session. To run several tasks, run each one in a fresh session, in order, in the same copy.

## Report

```sh
pnpm bench:report -- bench/runs/without-hook bench/runs/with-hook
```

The first directory is A and the second is B. Each delta is B minus A. The total row adds up the rows above it. The report prints a markdown table, then the same numbers as CSV in a fenced block. Add `--out <dir>` to write `report.md` and `report.csv` to a directory instead.

To see what the agent added, compare a run with the untouched fixture: `pnpm bench:report -- bench/fixtures/shop bench/runs/without-hook`.

## How it counts

The report lints every JavaScript and TypeScript file in each directory with the plugin's target rules switched on: `no-file-header-comments`, `no-trailing-comments`, `no-statement-comments` and each declaration rule. The plugin gives every comment exactly one target, so each comment is reported by one rule, and the rule decides its category. `no-comments` is left out because it overlaps the target rules. `dist/`, `coverage/` and `node_modules/` are skipped.

The directory's own ESLint config is not used, and inline config is off, so an `eslint-disable` comment cannot hide a comment from the count. Directives, such as `eslint-disable` and `@ts-expect-error`, are never counted, because the plugin never reports them.

| Measure  | Definition                                                                                                     |
| -------- | -------------------------------------------------------------------------------------------------------------- |
| Comments | The number of comments                                                                                         |
| Lines    | The lines each comment spans, summed                                                                           |
| Tokens   | For each category, the characters of its comments, delimiters included, divided by 4 and rounded to an integer |

Four characters per token is a rough average for English text and code. It is an estimate and matches no tokenizer exactly. Change it with `--chars-per-token <n>`.

A file that does not parse is not counted. The report names it on stderr.
