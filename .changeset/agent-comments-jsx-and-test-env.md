---
"eslint-plugin-agent-comments": minor
---

A JSX comment on its own line, such as `{/* Header */}`, is now a statement comment that `no-statement-comments` reports, not a trailing comment: the braces around it no longer count as code on the line. A JSX comment next to an element on the same line is still a trailing comment.

Jest and Vitest environment pragmas (`@jest-environment`, `@jest-environment-options` and `@vitest-environment`) are now directives, so no rule reports them.

The README now describes how JSX comments are matched, lists the environment pragmas among the directives, and names Codex among the agents `eslint-agents-hook` works with.
