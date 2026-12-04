---
"eslint-plugin-agent-comments": minor
---

`eslint --fix` now removes statement and trailing comments. `no-statement-comments`, `no-trailing-comments` and `no-comments` declare `meta.fixable`, and `no-comments` fixes only statement and trailing comments. A fix removes a comment that takes whole lines or ends a line after code. Comments with code after them, block comments that span lines between code, JSX comment containers, JSDoc comments and comments within the lines of a counted coverage directive (`/* c8 ignore next 3 */`) are only suggested. To keep comments under `--fix`, use `--fix-type problem,layout`, or run `--fix` with a config that turns these rules off.

Every rule now offers an editor suggestion that removes the comment it reports. Directives are never removed. A comment below a directive that applies to the next line or node, with only blank lines or comments in between, gets no fix or suggestion.

More comments are now directives, so no rule reports them: source map comments (`//# sourceMappingURL=`, `//# sourceURL=`), region markers (`#region`, `#endregion`), `NOSONAR`, `nosemgrep`, `cspell:`, `noinspection` and `@refresh`.
