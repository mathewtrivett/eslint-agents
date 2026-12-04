# ESLint suppressions ratchet

A GitHub Action that stops [ESLint bulk suppressions](https://eslint.org/docs/latest/use/suppressions) from growing. A pull request that adds suppressions fails.

## What it checks

On a pull request, the action:

- Fails when a count in `eslint-suppressions.json` is higher than on the base branch, or a file or rule entry is new.
- Runs ESLint with the suppressions applied. A violation that is not suppressed fails the check.
- Checks the file is pruned. When ESLint would remove suppressions that no longer occur, the check fails or warns, as `mode` says.
- Writes one report as a pull request comment and updates it on every run.

On a push to the default branch with `auto-prune: true`, the action prunes the file and opens a pull request with the result.

The action runs ESLint from your project, in the job's working directory, as `eslint --prune-suppressions --suppressions-location <copy> .` on a temporary copy of the file. Your file is left as it is.

## Usage

Install your dependencies before the action runs.

```yaml
name: ESLint suppressions

on:
  pull_request:

jobs:
  ratchet:
    runs-on: ubuntu-latest
    permissions:
      contents: read
      pull-requests: write
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with:
          node-version: 24.x
      - run: npm ci
      - uses: mathewtrivett/eslint-agents/ratchet@v1
```

`pull-requests: write` lets the action write its comment. `issues: write` works too. Without either, the report goes to the job summary.

The action fetches the base commit itself, so the default `fetch-depth` of `actions/checkout` is enough.

### Auto-prune

```yaml
name: Prune ESLint suppressions

on:
  push:
    branches: [main]

jobs:
  prune:
    runs-on: ubuntu-latest
    permissions:
      contents: write
      pull-requests: write
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with:
          node-version: 24.x
      - run: npm ci
      - uses: mathewtrivett/eslint-agents/ratchet@v1
        with:
          auto-prune: true
```

`contents: write` lets the action create the `prune-branch` and commit the pruned file to it. `pull-requests: write` lets it open the pull request. The repository must also allow GitHub Actions to create pull requests: in Settings, Actions, General, Workflow permissions, select "Allow GitHub Actions to create and approve pull requests".

The action resets `prune-branch` to the pushed commit on every run, commits the pruned file, and opens a pull request unless one is already open from that branch.

A pull request opened with `GITHUB_TOKEN` does not start `pull_request` workflows until someone with write access approves the runs. To start them straight away, pass a different token in `github-token`.

## Inputs

| Input                   | Default                             | Description                                                                                    |
| ----------------------- | ----------------------------------- | ---------------------------------------------------------------------------------------------- |
| `scope`                 | `agent-comments`                    | `agent-comments` counts only rules that start with `agent-comments/`. `all` counts every rule. |
| `suppressions-location` | `eslint-suppressions.json`          | The suppressions file, relative to the working directory. It must be a file.                   |
| `mode`                  | `fail`                              | `fail` or `warn`. What to do when suppressions could be pruned but were not.                   |
| `comment`               | `true`                              | Write the report as a pull request comment. When `false`, the report goes to the job summary.  |
| `auto-prune`            | `false`                             | On a push to the default branch, prune the file and open a pull request with it.               |
| `prune-branch`          | `eslint-ratchet/prune-suppressions` | The branch auto-prune commits to.                                                              |
| `github-token`          | `${{ github.token }}`               | The token for the comment and the auto-prune pull request.                                     |

`scope` applies to every count: the ratchet, the prune check, the report and `remaining`. Auto-prune always commits the whole file as ESLint prunes it.

## Outputs

| Output      | Description                                                                                       |
| ----------- | ------------------------------------------------------------------------------------------------- |
| `remaining` | Suppressed violations in scope that still occur: the counts in the file after ESLint prunes it.   |
| `tokens`    | Approximate tokens of comments the pull request removed. `0` on events other than a pull request. |

## The report

The report has a table of the rules whose suppressed counts changed. Base is the count on the base branch. Head is the count that still occurs on the pull request, after pruning. It also gives the remaining count, the token estimate, and any problems: higher counts, new entries and suppressions that could be pruned.

The comment starts with the hidden marker `<!-- eslint-ratchet -->`. The action finds its comment by that marker and updates it in place.

## How the token estimate works

The suppressions file holds counts only. The action measures the comments in the source files.

1. It finds the files whose suppressed `agent-comments/` count fell between the base branch and the pull request, after pruning.
2. For each file, it counts the characters of every comment in the base version and in the pull request version, delimiters included. A deleted file counts as having no comments.
3. It adds up the drop in each file. A file whose comment characters grew adds nothing.
4. It divides the total by 4 and rounds. Four characters per token is a common rule of thumb for English text and code. Real tokenizers differ.

The count covers every comment in those files, including comments that no rule reported. Comments are found with a small scanner that skips strings, template literals and regular expressions. It may misread a regular expression in an unusual position. Files whose `agent-comments/` count did not fall add nothing, whatever their comments.

The estimate uses `agent-comments/` rules with either `scope`, because they are the rules that report comments.

## ESLint version

The action needs ESLint 9.24.0 or later. Bulk suppressions and `--prune-suppressions` first shipped in 9.24.0. The action reads the version from your installed ESLint and fails with a message below that.

## Pull requests from forks

On a `pull_request` from a fork, `GITHUB_TOKEN` is read-only. The action cannot write its comment. It writes the same report to the job summary instead and does not fail for that reason. The ratchet, lint and prune checks still run.

The action does not support `pull_request_target`, which checks out the base branch.

## Limits

- A renamed file shows as a new entry, so moving a file with suppressions fails the ratchet. Commit the rename on its own, or accept the failure in that pull request.
- The action lints `.` with your ESLint configuration. It does not take extra ESLint arguments.

## Development

The action runs `dist/index.js` with the runner's `node`. The bundle is built from `src` with `pnpm --filter eslint-ratchet build` and committed, because the runner downloads the action at its ref and runs no build. CI fails when the committed bundle differs from a fresh build.
