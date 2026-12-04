# agent-comments-hook

A hook for coding agents that lints each file the agent edits with the project's ESLint config and hands the errors back to the agent. By default it reports the rules from [`eslint-plugin-agent-comments`](../eslint-plugin-agent-comments), so the agent sees an error right after the edit that caused it.

## Quick start

```sh
npm install --save-dev eslint eslint-plugin-agent-comments agent-comments-hook
npx agent-comments-hook init --harness claude
```

Configure `eslint-plugin-agent-comments` in `eslint.config.js` as its [README](../eslint-plugin-agent-comments/README.md) shows. Requires ESLint 9 or 10 with flat config, and Node `^22.13.0 || >=24`.

## Harnesses

| Harness     | `--harness` | Settings file           | Event         | Matcher               | How the errors reach the agent                                         |
| ----------- | ----------- | ----------------------- | ------------- | --------------------- | ---------------------------------------------------------------------- |
| Claude Code | `claude`    | `.claude/settings.json` | `PostToolUse` | `Edit\|Write`         | Exit code 2, with the errors on stderr                                 |
| Gemini CLI  | `gemini`    | `.gemini/settings.json` | `AfterTool`   | `write_file\|replace` | Exit code 0, with the errors in `hookSpecificOutput.additionalContext` |

Cursor and Codex are not supported yet. `--harness cursor` and `--harness codex` exit with an error.

## Setup

`agent-comments-hook init` adds the hook to each harness's project settings file:

```sh
npx agent-comments-hook init --harness claude --harness gemini
```

With no `--harness`, it sets up every supported harness. It keeps the settings and hooks already in the file, and a second run changes nothing. `--dry-run` prints the resulting JSON and writes nothing.

The hook runs the copy of `agent-comments-hook` installed in the project's `node_modules`. [examples/claude-code](examples/claude-code/.claude/settings.json) and [examples/gemini-cli](examples/gemini-cli/.gemini/settings.json) show the settings it writes.

## What the hook does

The harness passes the tool call's event as JSON on stdin. The hook reads the edited file from `tool_input.file_path`, resolved against the event's `cwd`. It skips the file when its extension is not linted, when it no longer exists, or when the project's ESLint config ignores it. Otherwise it lints the file with the ESLint Node API from the event's `cwd`.

It reports errors only, one per line:

```text
src/widget.ts:2 agent-comments/no-comments Comments are not allowed here.
```

After 20 lines it adds `+N more`. When there are no errors, it exits 0 with no output.

On ESLint 10.1 and later, it applies the project's `eslint-suppressions.json`, so suppressed errors are not reported.

## Options

| Option                | Default                                 | Description                                                  |
| --------------------- | --------------------------------------- | ------------------------------------------------------------ |
| `--harness <name>`    |                                         | The harness that runs the hook: `claude` or `gemini`         |
| `--only <plugin>`     | `agent-comments`                        | Reports the rules of this plugin. Repeat it for more plugins |
| `--all`               |                                         | Reports every rule                                           |
| `--max-messages <n>`  | `20`                                    | The number of errors listed before `+N more`                 |
| `--extensions <list>` | `.js,.jsx,.mjs,.cjs,.ts,.tsx,.mts,.cts` | The file extensions to lint, separated by commas             |

## Harnesses without hooks

For an agent that does not run hooks, tell it to lint in `AGENTS.md`, as in [examples/AGENTS.md](examples/AGENTS.md), and lint staged files before each commit, as in [examples/pre-commit](examples/pre-commit).

## License

[MIT](LICENSE)
