---
"eslint-plugin-agent-comments": minor
---

Every rule now offers an editor suggestion that removes the comment it reports. `no-statement-comments`, `no-trailing-comments` and `no-comments` take `fix: true`, which removes the comments they report with `--fix`; `no-comments` fixes only statement comments and trailing comments. Fixing is off by default. It removes only comments that take whole lines and comments that end a line after code. Comments with code after them, JSX comment containers and JSDoc comments are only suggested. Directives are never removed, and a comment below a directive that applies to the next line or node, with only blank lines or comments in between, gets no fix or suggestion.

Source map comments (`//# sourceMappingURL=`, `//# sourceURL=`) and region markers (`#region`, `#endregion`) are now directives, so no rule reports them.
