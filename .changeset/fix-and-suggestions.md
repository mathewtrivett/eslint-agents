---
"eslint-plugin-agent-comments": minor
---

Every rule now offers an editor suggestion that removes the comment it reports. `no-statement-comments`, `no-trailing-comments` and `no-comments` take `fix: true`, which removes the comments they report with `--fix`; `no-comments` fixes only statement comments and trailing comments. Fixing is off by default, and JSDoc comments are never fixed. Directives are never removed, and a comment directly after a directive that applies to the next line or node, on the line below or the same line, gets no fix or suggestion.

Source map comments (`//# sourceMappingURL=`, `//# sourceURL=`) and region markers (`#region`, `#endregion`) are now directives, so no rule reports them.
