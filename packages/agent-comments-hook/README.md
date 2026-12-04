# agent-comments-hook

A hook for coding agents that lints each file the agent edits with the project's ESLint config and hands the errors back to the agent. By default it reports the rules from [`eslint-plugin-agent-comments`](../eslint-plugin-agent-comments).

## Quick start

```sh
npm install --save-dev eslint eslint-plugin-agent-comments agent-comments-hook
npx agent-comments-hook init --harness claude
```

Configure `eslint-plugin-agent-comments` in `eslint.config.js` as its [README](../eslint-plugin-agent-comments/README.md) shows. Requires ESLint 9 or 10 with flat config, and Node `^22.13.0 || >=24`.

## Harnesses

| Harness     | `--harness` | Settings file           | Event         | Matcher               | Project directory    | Output field                           |
| ----------- | ----------- | ----------------------- | ------------- | --------------------- | -------------------- | -------------------------------------- |
| Claude Code | `claude`    | `.claude/settings.json` | `PostToolUse` | `Edit\|Write`         | `CLAUDE_PROJECT_DIR` | `decision: "block"` with `reason`      |
| Gemini CLI  | `gemini`    | `.gemini/settings.json` | `AfterTool`   | `write_file\|replace` | `GEMINI_PROJECT_DIR` | `hookSpecificOutput.additionalContext` |

The hook exits 0 and writes the errors to stdout as one JSON object, in the field the table names. Each harness adds that field to the tool result and keeps the result. Claude Code uses `decision: "block"` because Claude Code acts on a block reason, and `additionalContext` is advisory. Gemini CLI uses `additionalContext` because its `deny` replaces the tool result.

Cursor and Codex are not supported yet. Any other `--harness` exits with an error.

## Setup

`agent-comments-hook init` adds the hook to each harness's project settings file:

```sh
npx agent-comments-hook init --harness claude --harness gemini
```

With no `--harness`, it sets up every supported harness. It keeps the settings and hooks already in the file. When the file already has an `agent-comments-hook` hook, it leaves that hook as it is, so a second run changes nothing. `--dry-run` prints the resulting JSON and writes nothing.

Run it from the project directory, after installing the package. The hook runs the installed copy of `agent-comments-hook`, found in the `node_modules` of the project directory or of a directory above it, as in a workspace. [examples/claude-code](examples/claude-code/.claude/settings.json) and [examples/gemini-cli](examples/gemini-cli/.gemini/settings.json) show the settings it writes.

## What the hook does

The harness passes the tool call's event as JSON on stdin. The hook reads the edited file from `tool_input.file_path`, resolved against the event's `cwd`. It lints the file with the ESLint Node API from the project directory, which the harness sets in the environment, or from the event's `cwd` when it is not set. It skips the file when it no longer exists or when the project's ESLint config ignores it, which includes files that no config block matches.

It reports errors only, one per line:

```text
src/widget.ts:2 agent-comments/no-comments Comments are not allowed here.
```

The paths are relative to the project directory. After 20 lines it adds `+N more`. When there are no errors, it exits 0 with no output.

On ESLint 10.1 and later, it applies the project's `eslint-suppressions.json`, so suppressed errors are not reported.

## Options

| Option               | Default          | Description                                           |
| -------------------- | ---------------- | ----------------------------------------------------- |
| `--harness <name>`   |                  | The harness that runs the hook: `claude` or `gemini`  |
| `--only <namespace>` | `agent-comments` | Reports the rules whose ID starts with `<namespace>/` |
| `--all`              |                  | Reports every rule                                    |
| `--max-messages <n>` | `20`             | The number of errors listed before `+N more`          |

## Harnesses without hooks

For an agent that does not run hooks, tell it to lint in `AGENTS.md`, as in [examples/AGENTS.md](examples/AGENTS.md), and lint staged files before each commit, as in [examples/pre-commit](examples/pre-commit).

## License

[MIT](LICENSE)
