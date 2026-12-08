# eslint-suppression-burndown

Shows how a project's [ESLint bulk suppressions](https://eslint.org/docs/latest/use/suppressions) go down over time, in total, by rule, by plugin or by file. It reads the history of the suppressions file from git, so it needs no setup and shows the whole history from its first run.

## Why

Adopting lint, or a new rule, in an existing codebase means living with the violations already there and burning them down incrementally. ESLint's bulk suppressions make the first part easy. This makes the second part visible: a feedback loop for a team to see their lint debt pay off, and a reason to keep going.

## Other tools

Other tools that help adopt rules incrementally keep their own record of existing violations instead of ESLint's suppressions file, and only know where the count is now, not how it got there.

| Tool                                                                                                                                                   | What it keeps                                                 | History                           |
| ------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------- | --------------------------------- |
| ESLint bulk suppressions                                                                                                                               | `eslint-suppressions.json`, built into ESLint                 | None. This tool reads it from git |
| [`@rushstack/eslint-bulk`](https://www.npmjs.com/package/@rushstack/eslint-bulk)                                                                       | `.eslint-bulk-suppressions.json`, by patching ESLint          | None                              |
| [`eslint-seatbelt`](https://www.npmjs.com/package/eslint-seatbelt)                                                                                     | Allowed errors per file in a `.tsv`, through an ESLint plugin | None                              |
| [`eslint-ratchet`](https://www.npmjs.com/package/eslint-ratchet), [`eslint-formatter-ratchet`](https://www.npmjs.com/package/eslint-formatter-ratchet) | A high-water mark of errors                                   | The current mark                  |
| [`betterer`](https://www.npmjs.com/package/@betterer/cli)                                                                                              | Its own results file, for ESLint, TypeScript and other tests  | The current results               |

This tool works with ESLint's own suppressions, so there is nothing to install in ESLint and nothing to set up. Because it reads the file's git history, it shows the whole burndown from the first run, by rule, by file or for any area.

## Quick start

From the directory ESLint runs in:

```sh
npx eslint-suppression-burndown
```

```md
## ESLint suppressions

48 suppressed, down 139 (74%) since 2026-09-01.

██▇▇▇▆▆▆▅▅▄▄▄▃▃▃▂▂▂▁ 2026-09-01 to 2026-12-05

| Rule                                 | 2026-09-01 | Now | Change |
| ------------------------------------ | ---------: | --: | -----: |
| `agent-comments/no-comments`         |         96 |  18 |    -78 |
| `@typescript-eslint/no-explicit-any` |         79 |  30 |    -49 |
| `no-console`                         |         12 |   0 |    -12 |
| Total                                |        187 |  48 |   -139 |
```

## Use cases

| Question                                    | Command                                                        |
| ------------------------------------------- | -------------------------------------------------------------- |
| Is our lint debt going down?                | `npx eslint-suppression-burndown`                              |
| How did we do since a date?                 | `npx eslint-suppression-burndown --from 2026-11-01`            |
| How did we do since the last release?       | `npx eslint-suppression-burndown --from v1.2.0`                |
| What does this branch change?               | `npx eslint-suppression-burndown --from origin/main --changed` |
| How many of a new rule are left, and where? | `npx eslint-suppression-burndown --rules curly --by file`      |
| How is one plugin's adoption going?         | `npx eslint-suppression-burndown --rules @typescript-eslint/`  |
| Which plugins have the most left?           | `npx eslint-suppression-burndown --by plugin --sort count`     |
| Just the total, without the table?          | `npx eslint-suppression-burndown --total-only`                 |
| How is my area doing?                       | `npx eslint-suppression-burndown --files "src/checkout/**"`    |
| What should I fix next?                     | `npx eslint-suppression-burndown --by file --sort count`       |
| What are the numbers for a script or chart? | `--format json` or `--format benchmark`                        |

`--from` takes a date (`YYYY-MM-DD`) or any git revision: a branch, tag or commit. With a revision, it compares with the merge base of that revision and `HEAD`, the commit your branch started from. Against a branch, that shows only your branch's changes, as a pull request diff does, even if the branch has moved on. Against a tag or commit your branch contains, the merge base is that commit, so it shows the change since then.

Requires git and Node `^22.13.0 || >=24`. It does not run ESLint.

## Options

| Option                                 | Default                    | Description                                                                                                                                          |
| -------------------------------------- | -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `--from <date\|revision>`              | The file's first commit    | Compare with a date, or with the merge base of a branch, tag or commit and `HEAD`. With `benchmark`, also write 0 for rules finished since then.     |
| `--rules <rule-or-prefix/>`            | Every rule                 | Count only these rules. An entry that ends in `/` is a plugin prefix. Repeat, or separate with commas.                                               |
| `--files <glob>`                       | Every file                 | Count only files that match. Repeat for more.                                                                                                        |
| `--sort <change\|count>`               | `change`                   | Sort rows by change, biggest drop first, or by the count now, biggest first.                                                                         |
| `--changed`                            |                            | Show only the rows that changed.                                                                                                                     |
| `--total-only`                         |                            | Show only the total, with no rows. With `benchmark`, write only the total entry.                                                                     |
| `--by <rule\|plugin\|file>`            | `rule`                     | Group the counts by rule, by plugin or by file. Core rules are grouped under `eslint`.                                                               |
| `--suppressions-location <path>`       | `eslint-suppressions.json` | The suppressions file, as in ESLint's own flag.                                                                                                      |
| `--format <markdown\|json\|benchmark>` | `markdown`                 | JSON gives the same numbers, with the trend line as the commits that changed the file. `benchmark` gives the counts now for github-action-benchmark. |

## How it counts

- The suppressions file records a count for each file and rule. Each total is the sum of those counts.
- The trend reads the file at each commit that changed it, following the first parent from `HEAD`. "Now" is the file in the working tree, so uncommitted changes count.
- With a `--from` date, the starting counts are the file as it was at that date.
- With a `--from` revision, the starting counts are the file at the merge base of the revision and `HEAD`, not at the revision itself, so changes made on the base branch since yours started don't count.
- In JSON, the trend line has a point for the start, each commit that changed the file, with its SHA, and now. The Markdown line samples it at 20 evenly spaced times, so gaps between commits show as flat stretches.
- `--files` globs match the paths as the suppressions file writes them, relative to the directory ESLint runs in.

## Monorepos

The suppressions file sits where ESLint runs, and its paths are relative to that directory. The CLI reads `--suppressions-location` and `--files` the same way, relative to where it runs.

If ESLint runs once from the root, there is one file. Use `--files` for a package:

```sh
npx eslint-suppression-burndown --files "packages/web/**"
```

If each package runs ESLint itself, each has its own file. Run the CLI in the package, or point at its file from the root:

```sh
cd packages/web && npx eslint-suppression-burndown
npx eslint-suppression-burndown --suppressions-location packages/web/eslint-suppressions.json
```

For every package:

```sh
for package in packages/*/; do
  echo "### ${package%/}"
  (cd "$package" && npx eslint-suppression-burndown)
done
```

`--from` works in a package too. For charts, give each package its own github-action-benchmark step with its own `name`, so the packages' rules are kept apart.

## Paying down lint debt with a team

ESLint already fails on a new violation that is not suppressed, and on suppressions that no longer occur. Two things are left: who may add suppressions, and showing the team the debt going down.

### Review new suppressions

Adding suppressions with `--suppress-all` or `--suppress-rule` passes lint. To make it a reviewed decision, give the file owners in `CODEOWNERS`:

```text
eslint-suppressions.json @your-org/your-team
```

### Show the trend

In GitHub Actions, write the report to the job summary. The trend needs the whole history, so check out with `fetch-depth: 0`.

```yaml
name: Lint debt

on:
  push:
    branches: [main]
  schedule:
    - cron: "0 9 * * 1"

jobs:
  burndown:
    runs-on: ubuntu-latest
    permissions:
      contents: read
    steps:
      - uses: actions/checkout@v7
        with:
          fetch-depth: 0
      - uses: actions/setup-node@v7
        with:
          node-version: 24.x
      - run: npx eslint-suppression-burndown >> "$GITHUB_STEP_SUMMARY"
```

On a pull request, show what it changes:

```yaml
- run: npx eslint-suppression-burndown --from "origin/$GITHUB_BASE_REF" --changed >> "$GITHUB_STEP_SUMMARY"
```

To post it as a comment, pass the output to any action that writes pull request comments.

### Chart it with github-action-benchmark

[github-action-benchmark](https://github.com/benchmark-action/github-action-benchmark) keeps a value from every run and draws a chart for each, on GitHub Pages. `--format benchmark` gives the counts now, one entry per rule and a total, in its `customSmallerIsBetter` format:

```json
[
  { "name": "suppressions/no-console", "unit": "suppressions", "value": 4 },
  { "name": "total/suppressions", "unit": "suppressions", "value": 6 }
]
```

Choose how much to chart with the same options as the report:

| Charts                              | Command                                                                          |
| ----------------------------------- | -------------------------------------------------------------------------------- |
| The total only                      | `npx eslint-suppression-burndown --format benchmark --total-only`                |
| One per plugin, and the total       | `npx eslint-suppression-burndown --format benchmark --by plugin`                 |
| One per rule, and the total         | `npx eslint-suppression-burndown --format benchmark`                             |
| One per file, and the total         | `npx eslint-suppression-burndown --format benchmark --by file`                   |
| One plugin's rules, and their total | `npx eslint-suppression-burndown --format benchmark --rules @typescript-eslint/` |

`--rules` and `--files` narrow any of them, and the total counts only what they select.

A rule, plugin or file that the latest change to the suppressions file removed gets a value of 0, so its chart ends at 0 rather than at its last count. It keeps getting 0 until the file changes again, then it is left out and its chart stops. That reads the file's history, so the checkout needs it all.

What the charts show as the suppressions change:

- **A rule is burned down to 0.** Its chart drops to 0 and stays there until the next change to the file. The total keeps going.
- **Every rule reaches 0.** All their charts end at 0 together. The total stays on the page at 0.
- **A new rule is adopted.** Its chart starts at its count, and the total goes up, even after it was at 0.
- **A finished rule is suppressed again.** Its chart carries on from 0 to the new count, so the slip shows.
- **Charting starts on a project with an existing file.** Only the rules suppressed now are charted. Rules fixed before then don't appear.
- **A rule is renamed.** The old name drops to 0 and the new name starts.

If the chart job doesn't run on the push that finishes a rule, and the next push changes the file again, that rule never gets its 0, and its chart stops at its last count. To record the 0s that were missed, run the chart once with `--from`, a date or a commit from before they were finished:

```sh
npx eslint-suppression-burndown --format benchmark --from 2026-12-01
```

Every rule that was in the file since then, and is not now, gets 0 in that run. Leave `--from` out of the regular runs, or those rules get 0 in every run and their charts stay on the page.

1. Create an empty `gh-pages` branch once:

   ```sh
   git checkout --orphan gh-pages
   git rm -rf .
   git commit --allow-empty -m "Start gh-pages"
   git push origin gh-pages
   ```

2. In the repository's settings, under Pages, serve the `gh-pages` branch.

3. Add a workflow that runs on pushes to `main`. Benchmark data is stored by pushing to `gh-pages`, so don't run it on pull requests.

   ```yaml
   name: Lint debt chart

   on:
     push:
       branches: [main]

   jobs:
     chart:
       runs-on: ubuntu-latest
       permissions:
         contents: write
         deployments: write
       steps:
         - uses: actions/checkout@v7
           with:
             fetch-depth: 0
         - uses: actions/setup-node@v7
           with:
             node-version: 24.x
         - run: npx eslint-suppression-burndown --format benchmark > suppressions.json
         - uses: benchmark-action/github-action-benchmark@v1
           with:
             name: ESLint suppressions
             tool: customSmallerIsBetter
             output-file-path: suppressions.json
             github-token: ${{ secrets.GITHUB_TOKEN }}
             auto-push: true
             comment-on-alert: true
             alert-threshold: "110%"
   ```

4. The charts are at `https://<owner>.github.io/<repo>/dev/bench/`. With `comment-on-alert`, a push that raises a count by more than the threshold gets a commit comment.

The charts start at the first run. For the history before that, use the trend above. The benchmark step reads the suppressions file's history to find the rules and files that are gone, so check out with `fetch-depth: 0`.

This repository charts its own suppressions this way: [eslint-agents' lint debt](https://mathewtrivett.github.io/eslint-agents/dev/bench/).

## License

[MIT](LICENSE)
