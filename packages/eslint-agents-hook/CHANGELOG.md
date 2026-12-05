# eslint-agents-hook

## 0.1.0

### Minor Changes

- e4920b7: Add `eslint-agents-hook`, a hook for Claude Code and Gemini CLI that lints each file the agent edits with the project's ESLint config and feeds the errors back to the agent. `eslint-agents-hook init` adds the hook to `.claude/settings.json` and `.gemini/settings.json`.

### Patch Changes

- c7e433c: Parse options with commander. `--help` now describes each option, and `eslint-agents-hook init --help` describes `init`'s.
- 38ae3c0: Add search keywords.
