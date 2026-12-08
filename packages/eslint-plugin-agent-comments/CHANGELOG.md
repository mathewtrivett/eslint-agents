# eslint-plugin-agent-comments

## 0.4.0

### Minor Changes

- 7d678d5: Add `allow`, for comments a team keeps by convention, such as TODOs that cite a ticket. Every rule takes an `allow` option, and the `allow` setting applies to every rule that does not set its own. Each entry is a regular expression searched for anywhere in a comment's text: start it with `^` to match only at the start. A `//` comment that matches also keeps the `//` lines directly below it that start in the same column. With neither, nothing is allowed. A rule's `allow` replaces the setting, so `[]` stops one rule using it.

  Unlike `directives`, which are for markers tools read, the comment below an allowed comment is reported and fixed as usual. `allow` patterns are compiled with the `u` flag. `directives` entries are compiled as before and still match only at the start of a comment's text. A pattern in either that does not compile throws an error naming the setting or option it is in.

- 9a952ef: A JSX comment on its own line, such as `{/* Header */}`, is now a statement comment that `no-statement-comments` reports, not a trailing comment: the braces around it no longer count as code on the line. A JSX comment next to an element on the same line is still a trailing comment.

  Jest and Vitest environment pragmas (`@jest-environment`, `@jest-environment-options` and `@vitest-environment`) are now directives, so no rule reports them.

  The README now describes how JSX comments are matched, lists the environment pragmas among the directives, and names Codex among the agents `eslint-agents-hook` works with.

## 0.3.3

### Patch Changes

- b9e3021: The README links the comment results to where they were recorded in the repository's history, since the bench has been removed.

## 0.3.2

### Patch Changes

- 9af5608: Rules set their default options only in `meta.defaultOptions`. The deprecated top-level `defaultOptions`, which only ESLint 8 read, is gone.

## 0.3.1

### Patch Changes

- 9e23cef: Lint large files faster. The comment rules share one classification of each file instead of each building its own. Reporting a comment no longer costs time in proportion to the file's size, or to the number of comments directly above it.

  Add a Performance section to the README.

- de58783: Export the plugin's type as `AgentCommentsPlugin`.

## 0.3.0

### Minor Changes

- 93a509c: `eslint --fix` now removes statement and trailing comments. `no-statement-comments`, `no-trailing-comments` and `no-comments` declare `meta.fixable`, and `no-comments` fixes only statement and trailing comments. A fix removes a comment that takes whole lines or ends a line after code. Comments with code after them, block comments that span lines between code, JSX comment containers, JSDoc comments, comments within the lines of a counted coverage directive (`/* c8 ignore next 3 */`) and a comment that is the only content of a block, body or literal are only suggested. To keep comments under `--fix`, run `--fix` with a config that turns these rules off, and the other rules keep fixing. `--fix-type problem,layout` also keeps them, but stops every other rule's `suggestion` fixes too, such as those of `prefer-const`, `eqeqeq` and `curly`.

  Every rule now offers an editor suggestion that removes the comment it reports. Directives are never removed. A comment below a directive that applies to the next line or node, with only blank lines or comments in between, gets no fix or suggestion.

  More comments are now directives, so no rule reports them: source map comments (`//# sourceMappingURL=`, `//# sourceURL=`), region markers (`#region`, `#endregion`), the comments `no-fallthrough` and `default-case` read (`// falls through`, `// no default`), `NOSONAR`, `nosemgrep`, `cspell:`, `noinspection` and `@refresh`.

- e852b0f: Add two configurations. `recommended` bans file headers, comments in bodies, trailing comments, and comments on declarations the module does not export, so only the exported contract keeps its comments. `strict` bans every comment. Each registers the plugin, so `export default [agentComments.configs.recommended]` works on its own.
- 125bacb: Each target rule names its target in `meta.docs.target`, such as `trailing` or `class-member`. `no-comments` has none. The `Target` type is exported.

### Patch Changes

- e712e39: The README shows the bench results.
- fb5b457: The README compares the plugin with eslint-plugin-vibe-check, eslint-plugin-ban-comments, eslint-plugin-no-comments and eslint-plugin-no-comment-slop.
- a864a21: `no-comments` now says what to do instead of the comment: "Remove this comment. If the intent is unclear, rename the identifier or extract a function."
- 38ae3c0: Add search keywords.
- 0a50533: Describe the package as "ESLint rules to control comment bloat", and add the keywords `ai`, `llm`, `claude-code`, `cursor` and `codex`.
- 6f51c36: Type the plugin as ESLint's own `ESLint.Plugin`, so a TypeScript config that registers it, such as one using `defineConfig`, type-checks on ESLint 9 and 10.

## 0.2.0

### Minor Changes

- 9accf85: Replace the declaration rules' filters with one `ignores` option: a list of traits, where a comment on a declaration with any of them is ignored and the rest are reported. The traits are TypeScript's and typescript-eslint's names, and `!` negates one: `"!implements"` is a class with no `implements` clause.

  Breaking: the `exported`, `implements`, `static`, `accessibility` and `kind` options are gone. To migrate:

  | Before                      | After                               |
  | --------------------------- | ----------------------------------- |
  | `exported: false`           | `ignores: ["exported"]`             |
  | `exported: true`            | `ignores: ["!exported"]`            |
  | `implements: true`          | `ignores: ["!implements"]`          |
  | `implements: false`         | `ignores: ["implements"]`           |
  | `static: false`             | `ignores: ["static"]`               |
  | `static: true`              | `ignores: ["!static"]`              |
  | `accessibility: ["public"]` | `ignores: ["protected", "private"]` |
  | `kind: ["const"]`           | `ignores: ["!const"]`               |

  Several old options together become one list: `{ exported: false, kind: ["const"] }` is `{ ignores: ["exported", "!const"] }`.

  A member of an object type written outside an interface or type alias, such as a parameter's type, now takes `exported` from the module-level function, variable or class it is written in. Before, it matched only when `exported` was left out.

  `no-comments` takes `ignores` too, with every trait: `ignores: ["exported"]` bans every comment except those on exported declarations and their members. File headers, trailing comments and statement comments have no traits, so they are always reported.

  Every rule takes `message`, which replaces its own. On `no-comments`, a `contexts` entry's own `message` takes precedence.

  `no-comments` now matches a comment before a selected node only when it is attached to it, as the declaration rules attach comments: on its own line directly above, with no blank line in between. Before, any comment between the node and the code before it matched.

  The README has recipes for common setups.

## 0.1.0

### Minor Changes

- 86b2afe: First release: 13 rules that ban comments by what they are on (file headers, trailing comments, statements, and each kind of declaration), with filters such as `exported`, `implements` and `kind`, and `no-comments` for whole files or selected nodes.
