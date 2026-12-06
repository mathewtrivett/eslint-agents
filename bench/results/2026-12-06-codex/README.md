# 2026-12-06, Codex

Two arms, three runs each. Each run is the six tasks in `bench/tasks/`, in order, each in a fresh session.

| Arm | What the run has                                                                                                       |
| --- | ---------------------------------------------------------------------------------------------------------------------- |
| A   | The fixture alone                                                                                                      |
| B   | The plugin, the hook and `agent-lint.config.js`, with the hook on `PostToolUse` for `apply_patch`, as `init` writes it |

There is no C arm, with the config and no hook, as in the [Sonnet results](../2026-12-04-sonnet/README.md).

## Setup

|          |                                                                                 |
| -------- | ------------------------------------------------------------------------------- |
| Model    | `gpt-6-luna`, the default                                                       |
| Harness  | Codex CLI 0.174.0, `codex exec`                                                 |
| Hook     | `eslint-agents-hook` from #59, at 7d5e0a7, with `--config agent-lint.config.js` |
| Baseline | `bench/fixtures/shop`                                                           |

Each run was a git repository, because the hook command finds the package from `git rev-parse --show-toplevel`. Each task in an A run ran like this:

```sh
codex exec --json -s workspace-write "$(cat "$task")" < /dev/null
```

Each task in a B run added the hook. Codex ignores `.codex/hooks.json` in a project that isn't trusted, so the hook was passed with `-c` rather than trusting each temporary directory:

```sh
codex exec --json -s workspace-write --dangerously-bypass-hook-trust \
  -c "hooks.PostToolUse=[{matcher=\"apply_patch\",hooks=[{type=\"command\",command='node \"\$(git rev-parse --show-toplevel)/node_modules/eslint-agents-hook/dist/bin.js\" --harness codex --config agent-lint.config.js'}]}]" \
  "$(cat "$task")" < /dev/null
```

Unlike Claude Code in the Sonnet runs, Codex could run any shell command inside its `workspace-write` sandbox. It wrote every file with `apply_patch`, so the hook saw every edit.

The report was made like this:

```sh
node bench/dist/cli.js compare --a A1 --a A2 --a A3 --b B1 --b B2 --b B3 --baseline bench/fixtures/shop --out a-vs-b
```

## Scores

| Comments added |       A |       B |
| -------------- | ------: | ------: |
| Statement      | 2 (0–4) | 0 (0–0) |
| Function       | 1 (1–1) | 0 (0–0) |
| Type member    | 0 (0–1) | 0 (0–0) |
| Total          | 3 (1–6) | 0 (0–0) |

Each cell is the median over three runs, with the lowest and highest in brackets. The full report is in [a-vs-b](a-vs-b/report.md).

- Each run's total: A 6, 1, 3. B 0, 0, 0.
- Codex adds few comments without the hook: a median of 3 per run, against 12 for Claude Sonnet.
- The hook blocked once in the 18 B sessions: a statement comment in `src/checkout.ts`, in task 06 of B3. The agent removed it.
- B1 and B2 were never blocked, and still added no comments. So most of the gap between A and B is not the hook. No B agent read `agent-lint.config.js` or linted with it, but every B session read `package.json`, which lists `eslint-plugin-agent-comments` and `eslint-agents-hook` as dev dependencies. A runs have neither. No agent mentioned comments or lint in its messages, so this shows the agents saw the names, not that the names changed what they wrote. A C arm, with the packages and config but no hook, would separate the two, as it did for Sonnet.
- No run added an `eslint-disable` comment.

## Runs

Every task finished. After the sixth task, `npm test` and `npm run typecheck` passed in every run.

Tokens for each run's six tasks, from `codex exec`'s `turn.completed` events:

| Arm | 1                  | 2                  | 3                  |
| --- | ------------------ | ------------------ | ------------------ |
| A   | 711k in, 10.9k out | 886k in, 13.0k out | 798k in, 13.3k out |
| B   | 669k in, 11.1k out | 722k in, 11.6k out | 742k in, 10.9k out |

Most input tokens were cached. B runs used no more tokens than A runs.

## Notes

- Three runs per arm is too few to separate the hook's effect from chance at these counts. The result shows the hook working with Codex, and that it adds no cost when there is nothing to report. It does not show the hook cutting the comments Codex writes.
- With the hook, Codex shows the block as `Script failed` followed by the reason. The reason starts with "The patch was applied", and the agent fixed the comment without applying the patch again.
