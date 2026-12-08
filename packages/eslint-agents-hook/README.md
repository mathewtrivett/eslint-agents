# eslint-agents-hook

A hook for coding agents. After the agent edits a file, it lints that file with the project's ESLint config and feeds the errors back to the agent. When the agent finishes, it lints every file the agent changed, including files changed by shell commands and scripts, and sends the agent back to fix any errors.

## Quick start

```sh
npm install --save-dev eslint eslint-agents-hook
npx eslint-agents-hook init --harness claude
```

The hook reports the errors from whatever rules `eslint.config.js` turns on. Requires ESLint 9 or 10 with flat config, and Node `^22.13.0 || >=24`.

## Example: banning comments

[`eslint-plugin-agent-comments`](../eslint-plugin-agent-comments) bans comments by what they are on. With its rules on, an agent that writes a comment gets this back after the edit:

```text
src/shipping.js:2 agent-comments/no-comments Remove this comment. If the intent is unclear, rename the identifier or extract a function.
```

To report only that plugin's rules, pass `--only agent-comments` in the hook's command. In `AGENTS.md`, tell the agent to fix these errors by removing the comment, or by renaming the code so the name says what the comment said.

In a [comparison we ran](https://github.com/mathewtrivett/eslint-agents/tree/e8f4e89e88cc88c647a8eb07b02150dc6769edd8/bench/results/2026-12-04-sonnet), Claude Sonnet did six coding tasks on a small TypeScript project, six times for each setup. It added a median of 12 comments per run with no comment rules, 8.5 with the rules in a config it could read, and 3.5 with the same rules fed back by this hook.

## Harnesses

| Harness     | `--harness` | Settings file           | Event         | Matcher               | Project directory    | Output field                           |
| ----------- | ----------- | ----------------------- | ------------- | --------------------- | -------------------- | -------------------------------------- |
| Claude Code | `claude`    | `.claude/settings.json` | `PostToolUse` | `Edit\|Write`         | `CLAUDE_PROJECT_DIR` | `decision: "block"` with `reason`      |
| Gemini CLI  | `gemini`    | `.gemini/settings.json` | `AfterTool`   | `write_file\|replace` | `GEMINI_PROJECT_DIR` | `hookSpecificOutput.additionalContext` |
| Codex       | `codex`     | `.codex/hooks.json`     | `PostToolUse` | `apply_patch`         | the event's `cwd`    | `decision: "block"` with `reason`      |

The hook exits 0 and writes the errors to stdout as one JSON object, in the field the table names.

- Claude Code: `{"decision": "block", "reason": "<errors>"}`. The [hooks reference](https://code.claude.com/docs/en/hooks) says "`block` adds the `reason` next to the tool result. Claude still sees the original output", and that `additionalContext` is a "String added to Claude's context alongside the tool result." In our runs with Claude Code 2.1.336, on a file with two existing comments, the agent fixed them in 2 of 2 runs with `block` and in 0 of 2 runs with `additionalContext`.
- Gemini CLI: `{"hookSpecificOutput": {"hookEventName": "AfterTool", "additionalContext": "<errors>"}}`. The [hooks reference](https://geminicli.com/docs/hooks/reference) says `additionalContext` is "Text that is **appended** to the tool result for the agent", and that a `deny` reason "**replaces** the tool result sent back to the model".

- Codex: `{"decision": "block", "reason": "<errors>"}`, with the errors after the line `The patch was applied. ESLint reports these errors in the files it changed:`. The [hooks reference](https://learn.chatgpt.com/codex/hooks) says that for `PostToolUse`, Codex "replaces the tool result with that feedback", so the reason says the patch was applied. In our runs with Codex CLI 0.174.0, the model saw the reason under "Script failed", checked the file, and fixed the error without applying the patch again.

In Claude Code and Codex, `init` also adds the hook on the `Stop` event. See [When the agent finishes](#when-the-agent-finishes).

Cursor is not supported yet. Any other `--harness` exits with an error.

### Codex

Codex edits files with `apply_patch`, so the event has no `file_path`. The hook reads the patch in `tool_input.command` and lints every file it adds or updates, at its new path when the patch moves it. It skips files the patch deletes.

Codex has no environment variable for the project directory. The hook lints from the event's `cwd`, and its command finds the package from `git rev-parse --show-toplevel`, so the project must be a git repository.

Codex runs a project's `.codex/hooks.json` only once the project is trusted and the hook is reviewed. After `init`, open Codex in the project, trust it, and approve the hook in `/hooks`. Codex skips a changed hook until it is approved again, so do this again after `init` writes other options.

## Setup

`eslint-agents-hook init` adds the hook to each harness's project settings file:

```sh
npx eslint-agents-hook init --harness claude --harness gemini
```

With no `--harness`, it sets up every supported harness. It keeps the settings and hooks already in the file. When the file already has an `eslint-agents-hook` hook, it leaves that hook as it is, so a second run changes nothing. A project set up before the `Stop` hook existed gets it by running `init` again. When that hook runs with other options, `init` says so and leaves it unchanged. `--dry-run` prints the resulting JSON and writes nothing.

`init` takes the hook's options and writes them into the hook's command, so the settings file needs no editing:

```sh
npx eslint-agents-hook init --harness claude --config eslint.agents.config.js
```

An option value written this way cannot contain spaces, quotes, backslashes or `$`.

Run it from the project directory, after installing the package. The hook runs the installed copy of `eslint-agents-hook`, found in the `node_modules` of the project directory or of a directory above it, as in a workspace. [examples/claude-code](examples/claude-code/.claude/settings.json), [examples/gemini-cli](examples/gemini-cli/.gemini/settings.json) and [examples/codex](examples/codex/.codex/hooks.json) show the settings it writes.

## What the hook does

The harness passes the tool call's event as JSON on stdin. The hook reads the edited file from `tool_input.file_path`, or the files in Codex's patch, resolved against the event's `cwd`. It lints the file with the ESLint Node API from the file's project directory. For a file in a Claude Code worktree under `.claude/worktrees/<name>`, that is the worktree, because Claude Code keeps `CLAUDE_PROJECT_DIR` at the main checkout. Otherwise it is the directory the harness sets in the environment when the file is inside it, and the event's `cwd` when it is not. It skips the file when it is outside the project directory, when it no longer exists, or when the project's ESLint config ignores it, which includes files that no config block matches.

It reports errors only, one per line, as `file:line rule message`:

```text
src/shipping.js:1 no-var Unexpected var, use let or const instead.
```

A parse error has no rule, so it is reported with the rule `eslint`, and `--only` leaves it out. The paths are relative to the project directory. After 20 lines it adds `+N more`. When there are no errors, it exits 0 with no output.

On ESLint 10.1 and later, it applies the project's suppressions file, `eslint-suppressions.json` or the file passed with `--suppressions-location`, so suppressed errors are not reported. Below ESLint 10.1 the Node API cannot apply suppressions, so suppressed errors are reported.

## When the agent finishes

Agents don't only edit files through their edit tools. They also run scripts, codemods and shell commands that write files, and the hook after an edit never sees those changes. So in Claude Code and Codex, `init` also runs the hook on `Stop`, when the agent is about to finish its turn.

At `Stop`, the hook asks git which files in the project directory have changed: modified, staged or untracked, compared with `HEAD`. It lints those it can, in the same way as after an edit, with the same options. If there are errors, it blocks the stop with them, and the agent carries on to fix them:

```text
Before you finish, fix these ESLint errors in the files you changed:
src/shipping.js:1 no-var Unexpected var, use let or const instead.
```

It sends the agent back once per turn. When the agent is already continuing because of a `Stop` hook (`stop_hook_active` in the event), the hook lets it finish. It keeps no state of its own: git knows what changed, and the harness knows whether the agent has already been sent back.

Git can't tell who changed a file, so changes made before the session are linted too. Outside a git repository, the hook does nothing at `Stop`.

## Options

| Option                           | Default                    | Description                                                                                                                                                                 |
| -------------------------------- | -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `--harness <name>`               |                            | The harness that runs the hook: `claude`, `codex` or `gemini`                                                                                                               |
| `--only <rule-or-namespace>`     |                            | Reports only this rule, such as `no-var`, or the rules in this namespace, such as `agent-comments`                                                                          |
| `--max-messages <n>`             | `20`                       | The number of errors listed before `+N more`                                                                                                                                |
| `--suppressions-location <path>` | `eslint-suppressions.json` | The suppressions file, relative to the project directory, as in ESLint's own flag                                                                                           |
| `--config <path>`                | the project's config       | A flat config file to lint with instead of the project's, relative to the project directory, as in ESLint's own flag. It can give agents stricter rules than `npm run lint` |

## Harnesses without hooks

For an agent that does not run hooks, tell it to lint in `AGENTS.md`, as in [examples/AGENTS.md](examples/AGENTS.md), and lint staged files before each commit, as in [examples/pre-commit](examples/pre-commit).

## License

[MIT](LICENSE)
