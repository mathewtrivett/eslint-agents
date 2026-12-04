# ESLint suppression burndown

A GitHub Action for projects that use [ESLint bulk suppressions](https://eslint.org/docs/latest/use/suppressions). A pull request that adds suppressions fails. A pull request that removes them shows how many, rule by rule.

## What it checks

On a pull request, the action:

- Fails when a count in the suppressions file is higher than at the merge base of the pull request and its base branch, or a file or rule entry is new. A renamed file keeps its counts under its new path.
- Runs ESLint with the suppressions applied. A violation that is not suppressed fails the check.
- Checks the file is pruned. When ESLint would remove suppressions that no longer occur, the check fails or warns, as `unpruned` says.
- Writes the prune diff as one pull request comment and updates it on every run.

On a push to the default branch with `auto-prune: true`, the action prunes the file and opens a pull request with the result.

The action runs ESLint from your project in `working-directory`, as `eslint --prune-suppressions --suppressions-location <copy> .` on a temporary copy of the file. Your file is left as it is.

## Usage

No release is tagged yet. Pin a commit SHA of this repository in `uses`.

Install your dependencies before the action runs.

```yaml
name: ESLint suppressions

on:
  pull_request:

jobs:
  suppressions:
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
      - uses: mathewtrivett/eslint-agents/eslint-suppression-burndown@<commit-sha>
```

`pull-requests: write` lets the action write its comment. `issues: write` works too. Without either, the report goes to the job summary.

The action compares with `git merge-base <base sha> HEAD`, so later commits on the base branch do not count against the pull request. It works with the merge commit `actions/checkout` checks out by default, and with the pull request head when you set `ref`. In a shallow clone it fetches what it needs from `origin`. When the base commit is missing, it fetches that commit. When no merge base is found, it fetches one more commit of history behind `HEAD`. That is enough for the merge commit, whose parents include the base commit. When a merge base is still not found, as with a shallow pull request head, it fetches the whole history. These fetches use the credentials `actions/checkout` keeps by default. If you set `persist-credentials: false`, check out with `fetch-depth: 0` instead.

### Start using suppressions

When the merge base has no suppressions file, the pull request adds it. The action reports the counts on the branch as the starting point and does not fail on them. The lint and prune checks still run.

When the merge base has a suppressions file and the branch does not, the action warns. Check `suppressions-location` and `working-directory`.

### A project in a subdirectory

`working-directory` is the directory ESLint runs in, relative to the repository root. `suppressions-location` is relative to it.

```yaml
- uses: mathewtrivett/eslint-agents/eslint-suppression-burndown@<commit-sha>
  with:
    working-directory: apps/web
```

### Count some rules

`rules` limits every count to the rules you name. An entry that ends in `/` is a plugin prefix. Any other entry is a rule ID. To track the comments that [`eslint-plugin-agent-comments`](../packages/eslint-plugin-agent-comments) reports, and `no-console`:

```yaml
- uses: mathewtrivett/eslint-agents/eslint-suppression-burndown@<commit-sha>
  with:
    rules: |
      agent-comments/
      no-console
```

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
      - uses: mathewtrivett/eslint-agents/eslint-suppression-burndown@<commit-sha>
        with:
          auto-prune: true
```

`contents: write` lets the action create the `prune-branch` and commit the pruned file to it. `pull-requests: write` lets it open the pull request. The repository must also allow GitHub Actions to create pull requests: in Settings, Actions, General, Workflow permissions, select "Allow GitHub Actions to create and approve pull requests".

On every run the action resets `prune-branch` to the pushed commit and commits the pruned file. When a pull request from that branch is open, the action replaces its body with the new diff. Otherwise it opens one. When nothing is left to prune, it closes the open pull request. It refuses to run when `prune-branch` is the default branch, and fails the step. It does not check branch protection.

A pull request opened with `GITHUB_TOKEN` does not start `pull_request` workflows until someone with write access approves the runs. To start them straight away, pass a different token in `github-token`.

## Inputs

| Input                   | Default                             | Description                                                                                                      |
| ----------------------- | ----------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `working-directory`     | `.`                                 | The directory to run ESLint in, relative to the repository root. ESLint must be installed there or above it.     |
| `rules`                 | empty                               | Rule IDs, or plugin prefixes that end in `/`, separated by commas, spaces or new lines. Empty counts every rule. |
| `suppressions-location` | `eslint-suppressions.json`          | The suppressions file, relative to `working-directory`. It must be a file.                                       |
| `unpruned`              | `fail`                              | `fail` or `warn`. What to do when suppressions could be pruned but were not. Increases always fail.              |
| `comment`               | `true`                              | Write the report as a pull request comment. When `false`, the report goes to the job summary.                    |
| `auto-prune`            | `false`                             | On a push to the default branch, prune the file and open a pull request with it.                                 |
| `prune-branch`          | `eslint-suppression-burndown/prune` | The branch auto-prune commits to. It must not be the default branch.                                             |
| `github-token`          | `${{ github.token }}`               | The token for the comment and the auto-prune pull request.                                                       |

`rules` applies to every count: the increase check, the prune check, the report and the outputs. Auto-prune always commits the whole file as ESLint prunes it.

## Outputs

| Output      | Description                                                                                |
| ----------- | ------------------------------------------------------------------------------------------ |
| `remaining` | Suppressed violations of the counted rules that still occur, after ESLint prunes the file. |
| `diff`      | The prune diff by rule, as JSON.                                                           |

`diff` looks like this:

```json
{
  "rules": [{ "rule": "agent-comments/no-comments", "before": 12, "after": 9, "change": -3 }],
  "total": { "before": 20, "after": 17, "change": -3 }
}
```

On a pull request, before is the merge base. On other events, before is the committed file. After is the file once ESLint prunes it. `rules` lists only the rules whose count changed. `total` covers every counted rule.

## The report

The report is the prune diff as a table: one row per rule whose count changed, with its count before, after and the change, and a total row. Below it, the report lists any problems: higher counts, new entries and suppressions that could be pruned.

The comment starts with a hidden marker, `<!-- eslint-suppression-burndown:<hash> -->`. The hash comes from `working-directory`, `suppressions-location` and `rules`, so each set of inputs keeps its own comment. The action updates the comment whose body starts with the marker, whoever wrote it. That works with `GITHUB_TOKEN` and with a personal access token. A comment that quotes the marker further in is left alone.

When `comment` is `false`, or the token cannot write the comment, the report goes to the job summary of the run. The step log says so. A failure to write the comment does not fail the step.

## ESLint version

The action needs ESLint 9.24.0 or later. Bulk suppressions and `--prune-suppressions` first shipped in 9.24.0. The action reads the version from your installed ESLint and fails with a message below that. Its tests run on ESLint 9 and 10.

From ESLint 9.29.0, pruning also removes the entries of files that no longer exist. A pull request that deletes a suppressed file must commit the pruned suppressions file, or the prune check fails.

## Pull requests from forks

On a `pull_request` from a fork, `GITHUB_TOKEN` is read-only. The action cannot write its comment. It writes the same report to the job summary instead and does not fail for that reason. The increase, lint and prune checks still run.

The action does not support `pull_request_target`, which checks out the base branch.

## Limits

- Renames come from `git diff --find-renames`. A file that changed too much to count as a rename shows as a new entry.
- The action lints `.` with your ESLint configuration. It does not take extra ESLint arguments.

## Development

The action runs `dist/index.js` on the runner's Node 24. The bundle is built from `src` with `pnpm --filter eslint-suppression-burndown build` and committed, because the runner downloads the action at its ref and runs no build. CI fails when the committed bundle differs from a fresh build.
