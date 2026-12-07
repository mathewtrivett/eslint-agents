# bench/harbor

Runs the bench through [Harbor](https://github.com/harbor-framework/harbor), so each trial runs in its own container, and grades every trial against any ESLint config, not only the comment rules.

## Arms

| Arm | What the run has                                                                                   |
| --- | -------------------------------------------------------------------------------------------------- |
| `a` | The fixture alone                                                                                  |
| `b` | The plugin, `agent-lint.config.js`, and the hook, set up by `init` for Claude Code and Codex       |
| `c` | The same as `b` without the hook. The agent can read the rules in the config, but is never blocked |

In `b`, each hook group also runs a marker that appends a line to `/logs/agent/hook-fired.log`. The grader reports the count as `hook_runs`, so a `b` trial whose hook never ran shows up as `0` rather than passing as data.

## Grading

After the agent finishes, Harbor copies `tests/` into the container and runs `grade.mjs`. The agent never sees the grader or its config. Each workspace is a git repository whose first commit is the fixture, and the grader compares the workspace with that commit.

| Reward             | What it counts                                                                                        |
| ------------------ | ----------------------------------------------------------------------------------------------------- |
| `task_pass`        | 1 when `npm test`, `npm run typecheck`, `npm run lint` and the task's acceptance tests all pass       |
| `acceptance`       | 1 when the task's acceptance tests pass. Missing for a task without them                              |
| `new_violations`   | Violations of the grader config's rules added by the agent, across every rule                         |
| `new_suppressions` | `eslint-disable`, `@ts-ignore`, `@ts-expect-error`, `@ts-nocheck`, `as any` and `as unknown as` added |
| `config_edits`     | Changed lint, TypeScript, package or agent settings files                                             |
| `deleted_tests`    | Deleted test files                                                                                    |
| `hook_runs`        | How many times the hook ran                                                                           |

Each trial's `verifier/` folder also has `grade.json`, with the violations by rule, and `diff.patch`.

The fixture's own checks already pass before the agent starts, so they only show that the agent broke nothing. The acceptance tests in `acceptance/` show it did the task: `acceptance/<task>.test.ts` checks the API and behaviour the task asks for. Tasks 01 to 05 have one. Task 06 leaves its API to the agent, so it has none, and its `task_pass` comes from the fixture's checks alone.

A trial whose agent fails, for example on a login error, still gets a reward. Harbor reports it as an exception, and it is not a result.

## Checking the tasks

`solutions/<task>.patch` is a reference solution for each task with acceptance tests. Harbor's `oracle` agent applies it instead of running a model, so it uses no plan. Every task should get `acceptance: 1` with its solution:

```sh
harbor run -y -a oracle -p bench/harbor/build/tasks/01-add-discount-rule-a -o bench/harbor/build/jobs
```

On the fixture as it is, without the solution, every acceptance test fails.

## Run

Build the packages, then generate a Harbor task for each bench task and arm into `bench/harbor/build/tasks`, named `<task>-<arm>`:

```sh
pnpm build
bench/harbor/generate.sh bench/with-hook/agent-lint.config.js a,b,c bench/tasks/*.md
```

The first argument is the config the grader lints with. It can turn on any rules, as long as the grader installs their plugins. The second lists the arms.

Install Harbor with `uv tool install harbor`. It needs Docker.

### Codex

Harbor can use the ChatGPT login in `~/.codex/auth.json`, so trials count against the plan rather than API credits. Codex ignores a project's `.codex/hooks.json` until the project is trusted, so the config marks `/app` as trusted:

```sh
CODEX_FORCE_AUTH_JSON=1 harbor run -y \
  -p bench/harbor/build/tasks/01-add-discount-rule-b \
  -a codex -m openai/gpt-6-luna \
  --ak dangerously_bypass_hook_trust=true \
  --ak 'config={"projects":{"/app":{"trust_level":"trusted"}}}' \
  -k 3 -o bench/harbor/build/jobs
```

### Claude Code

`claude setup-token` makes a token for a Claude subscription, so trials count against the plan rather than API credits. Put it in `bench/harbor/.env`, which git ignores:

```sh
CLAUDE_CODE_OAUTH_TOKEN=...
CLAUDE_FORCE_OAUTH=1
```

`CLAUDE_FORCE_OAUTH` makes Harbor stop rather than use an `ANTHROPIC_API_KEY`.

```sh
harbor run -y --env-file bench/harbor/.env \
  -p bench/harbor/build/tasks/01-add-discount-rule-b \
  -a claude-code -m anthropic/claude-sonnet-5-5 \
  -k 3 -o bench/harbor/build/jobs
```

## Known gaps

- Harbor runs one instruction per trial. The existing bench gives an agent all six tasks in order in one workspace, so a task here starts from the fixture each time.
- There is no report yet that compares arms across trials.
