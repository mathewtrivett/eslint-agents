# eslint-plugin-agent-comments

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
