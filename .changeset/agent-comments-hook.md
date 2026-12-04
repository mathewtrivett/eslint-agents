---
"agent-comments-hook": minor
---

Add `agent-comments-hook`, a hook for Claude Code and Gemini CLI that lints each file the agent edits with the project's ESLint config and hands the `agent-comments` errors back to the agent. `agent-comments-hook init` adds the hook to `.claude/settings.json` and `.gemini/settings.json`.
