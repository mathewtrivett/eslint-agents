---
"eslint-plugin-agent-comments": minor
---

Replace the declaration rules' filters with one `exclude` option: a list of traits, where a comment on a declaration with any of them is allowed and the rest are reported. Each yes-or-no trait has a name for both answers.

Breaking: the `exported`, `implements`, `static`, `accessibility` and `kind` options are gone. To migrate:

| Before                              | After                                       |
| ----------------------------------- | ------------------------------------------- |
| `exported: false`                   | `exclude: ["exported"]`                     |
| `exported: true`                    | `exclude: ["notExported"]`                  |
| `implements: true`                  | `exclude: ["withoutInterface"]`             |
| `implements: false`                 | `exclude: ["withInterface"]`                |
| `static: false`                     | `exclude: ["static"]`                       |
| `static: true`                      | `exclude: ["instance"]`                     |
| `accessibility: ["public"]`         | `exclude: ["protected", "private"]`         |
| `kind: ["const"]`                   | `exclude: ["let", "var"]`                   |

Several old options together become one list: `{ exported: false, kind: ["const"] }` is `{ exclude: ["exported", "let", "var"] }`.

A member of an object type written outside an interface or type alias, such as a parameter's type, now takes its export trait from the module-level function, variable or class it is written in. Before, it matched only when `exported` was left out.
