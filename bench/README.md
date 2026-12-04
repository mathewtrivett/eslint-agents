# bench

The bench measures the comments a coding agent writes. It compares two runs of the same tasks, one without the eslint-agents hook and one with it. The hook in the second run lints with the comment rules on. For each kind of comment it reports how many there are, how many lines they take and roughly how many tokens they cost.

The bench is not published.

## Layout

| Path                             | What it holds                                                                                     |
| -------------------------------- | ------------------------------------------------------------------------------------------------- |
| `fixtures/shop/`                 | A small TypeScript shop project with tests, a lockfile and an ESLint config with no comment rules |
| `with-hook/agent-lint.config.js` | The config the hook lints with in run B: the shop's config with the comment rules on              |
| `tasks/`                         | Coding tasks to give the agent, one markdown prompt each. None mentions comments                  |
| `src/`                           | The counter and the CLI                                                                           |

## Produce two runs

Each run is a copy of the fixture in a temporary directory outside this repository, so the agent sees only the shop. Run these from the repository root after `pnpm build`.

Run A is the fixture with no hook:

```sh
RUN_A=$(mktemp -d)
cp -r bench/fixtures/shop/. "$RUN_A"
(cd "$RUN_A" && npm ci)
```

Run B adds the hook, which lints with `agent-lint.config.js`. That config turns the comment rules on. The project's `eslint.config.js` is the fixture's, so `npm run lint` is the same in both runs and reports no comments. Only the hook sees the comment rules. The plugin and the hook are installed from this workspace's build:

```sh
REPO=$(pwd)
RUN_B=$(mktemp -d)
cp -r bench/fixtures/shop/. "$RUN_B"
cp bench/with-hook/agent-lint.config.js "$RUN_B"
pnpm --filter eslint-plugin-agent-comments pack --pack-destination "$RUN_B"
pnpm --filter eslint-agents-hook pack --pack-destination "$RUN_B"
(cd "$RUN_B" && npm ci && npm install --save-dev ./eslint-plugin-agent-comments-*.tgz ./eslint-agents-hook-*.tgz)
(cd "$RUN_B" && node "$REPO/packages/eslint-agents-hook/dist/bin.js" init --harness claude)
```

`init` writes the hook without `--config`, so add it to the hook's `args` in `$RUN_B/.claude/settings.json`:

```sh
(cd "$RUN_B" && node -e '
const fs = require("node:fs");
const path = ".claude/settings.json";
const settings = JSON.parse(fs.readFileSync(path, "utf8"));
settings.hooks.PostToolUse[0].hooks[0].args.push("--config", "agent-lint.config.js");
fs.writeFileSync(path, JSON.stringify(settings, null, 2) + "\n");')
```

The hook's `args` then end with `"--harness", "claude", "--config", "agent-lint.config.js"`. This step goes away when `init` takes `--config` and writes it into the hook's `args`.

Start an agent session in each run. Give it the same task file from `tasks/`, pasted as the prompt. Do nothing else in the session. To run several tasks, run each one in a fresh session, in order, in the same run.

## Compare two runs

```sh
pnpm bench:report -- "$RUN_A" "$RUN_B"
```

The first directory is A and the second is B. Each delta is B minus A. The total row adds up the rows above it. The report prints a markdown table, then the same numbers as CSV in a fenced block. Add `--out <dir>` to write `report.md` and `report.csv` to a directory instead. Only the report goes to stdout.

To see what the agent added, compare a run with the untouched fixture: `pnpm bench:report -- bench/fixtures/shop "$RUN_A"`.

## Count one run

```sh
pnpm bench:count -- "$RUN_B" --out bench.json
```

`bench:count` writes the counts of one run as JSON for [github-action-benchmark](https://github.com/benchmark-action/github-action-benchmark) with `tool: customSmallerIsBetter`. Each entry has `name`, `unit` and `value`. There is one entry per category, named `comments/<category>`, with the number of comments, then `total/comments`, `total/lines` and `total/tokens`. Without `--out`, the JSON goes to stdout.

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
