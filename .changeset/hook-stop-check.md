---
"eslint-agents-hook": minor
---

In Claude Code and Codex, the hook now also runs when the agent finishes its turn. It lints every file git reports as changed in the project, so it catches files changed by shell commands, scripts and codemods that the hook after an edit never sees, and sends the agent back once to fix any errors. Run `eslint-agents-hook init` again to add the `Stop` hook to a project that already has the hook.
