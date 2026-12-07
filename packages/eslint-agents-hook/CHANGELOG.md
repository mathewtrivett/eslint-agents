# eslint-agents-hook

## 0.2.1

### Patch Changes

- b9e3021: The README links the comment results to where they were recorded in the repository's history, since the bench has been removed.

## 0.2.0

### Minor Changes

- 7d5e0a7: Support Codex with `--harness codex`. The hook lints every file an `apply_patch` adds or updates, and `init` writes `.codex/hooks.json`.

## 0.1.0

### Minor Changes

- e4920b7: Add `eslint-agents-hook`, a hook for Claude Code and Gemini CLI that lints each file the agent edits with the project's ESLint config and feeds the errors back to the agent. `eslint-agents-hook init` adds the hook to `.claude/settings.json` and `.gemini/settings.json`.

### Patch Changes

- c7e433c: Parse options with commander. `--help` now describes each option, and `eslint-agents-hook init --help` describes `init`'s.
- 38ae3c0: Add search keywords.
