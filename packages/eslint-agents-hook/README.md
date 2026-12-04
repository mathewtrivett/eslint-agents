# eslint-agents-hook

A hook for coding agents. After the agent edits a file, it lints that file with the project's ESLint config and feeds the errors back to the agent.

## Quick start

```sh
npm install --save-dev eslint eslint-agents-hook
npx eslint-agents-hook init --harness claude
```

The hook reports the errors from whatever rules `eslint.config.js` turns on. Requires ESLint 9 or 10 with flat config, and Node `^22.13.0 || >=24`.

## Example: banning comments

[`eslint-plugin-agent-comments`](../eslint-plugin-agent-comments) bans comments by what they are on. With its rules on, an agent that writes a comment gets this back after the edit:

```text
src/shipping.js:2 agent-comments/no-comments Comments are not allowed here.
```

To report only that plugin's rules, pass `--only agent-comments` in the hook's command. In `AGENTS.md`, tell the agent to fix these errors by removing the comment, or by renaming the code so the name says what the comment said.

## Harnesses

| Harness     | `--harness` | Settings file           | Event         | Matcher               | Project directory    | Output field                           |
| ----------- | ----------- | ----------------------- | ------------- | --------------------- | -------------------- | -------------------------------------- |
| Claude Code | `claude`    | `.claude/settings.json` | `PostToolUse` | `Edit\|Write`         | `CLAUDE_PROJECT_DIR` | `decision: "block"` with `reason`      |
| Gemini CLI  | `gemini`    | `.gemini/settings.json` | `AfterTool`   | `write_file\|replace` | `GEMINI_PROJECT_DIR` | `hookSpecificOutput.additionalContext` |

The hook exits 0 and writes the errors to stdout as one JSON object, in the field the table names. Each harness adds that field to the tool result and keeps the result. Claude Code adds `additionalContext` to the context next to the tool result, and adds a `block` decision's `reason` next to the tool result as feedback that Claude acts on, so the hook uses `block`. Gemini CLI uses `additionalContext` because its `deny` replaces the tool result.

Cursor and Codex are not supported yet. Any other `--harness` exits with an error.

## Setup

`eslint-agents-hook init` adds the hook to each harness's project settings file:

```sh
npx eslint-agents-hook init --harness claude --harness gemini
```

With no `--harness`, it sets up every supported harness. It keeps the settings and hooks already in the file. When the file already has an `eslint-agents-hook` hook, it leaves that hook as it is, so a second run changes nothing. `--dry-run` prints the resulting JSON and writes nothing.

Run it from the project directory, after installing the package. The hook runs the installed copy of `eslint-agents-hook`, found in the `node_modules` of the project directory or of a directory above it, as in a workspace. [examples/claude-code](examples/claude-code/.claude/settings.json) and [examples/gemini-cli](examples/gemini-cli/.gemini/settings.json) show the settings it writes.

## What the hook does

The harness passes the tool call's event as JSON on stdin. The hook reads the edited file from `tool_input.file_path`, resolved against the event's `cwd`. It lints the file with the ESLint Node API from the project directory, which the harness sets in the environment, or from the event's `cwd` when it is not set. It skips the file when it is outside the project directory, when it no longer exists, or when the project's ESLint config ignores it, which includes files that no config block matches.

It reports errors only, one per line, as `file:line rule message`:

```text
src/shipping.js:1 no-var Unexpected var, use let or const instead.
```

A parse error has no rule, so it is reported with the rule `eslint`, and `--only` leaves it out. The paths are relative to the project directory. After 20 lines it adds `+N more`. When there are no errors, it exits 0 with no output.

On ESLint 10.1 and later, it applies the project's suppressions file, `eslint-suppressions.json` or the file passed with `--suppressions-location`, so suppressed errors are not reported. Below ESLint 10.1 the Node API cannot apply suppressions, so suppressed errors are reported.

## Options

| Option                           | Default                    | Description                                                                                        |
| -------------------------------- | -------------------------- | -------------------------------------------------------------------------------------------------- |
| `--harness <name>`               |                            | The harness that runs the hook: `claude` or `gemini`                                               |
| `--only <rule-or-namespace>`     |                            | Reports only this rule, such as `no-var`, or the rules in this namespace, such as `agent-comments` |
| `--max-messages <n>`             | `20`                       | The number of errors listed before `+N more`                                                       |
| `--suppressions-location <path>` | `eslint-suppressions.json` | The suppressions file, relative to the project directory, as in ESLint's own flag                  |

## Harnesses without hooks

For an agent that does not run hooks, tell it to lint in `AGENTS.md`, as in [examples/AGENTS.md](examples/AGENTS.md), and lint staged files before each commit, as in [examples/pre-commit](examples/pre-commit).

## License

[MIT](LICENSE)
