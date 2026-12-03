# Rules and principles

Status: draft. Names and scope only. Rule options, custom messages and
implementation come later.

## What the package does

Agents, and people, write comments that repeat the code, narrate what it
does, or get left behind. This plugin lets a project choose, for each kind of
file, which comments are required and which are banned. Each rule covers one
position a comment can be in. The project's ESLint config decides which files
each rule runs on and how severe it is.

## Positions

Every comment in a file is in exactly one position. Each position belongs to
one `no-` rule and, where requiring it makes sense, one `require-` rule.

| Position         | What it covers                                                                                                    |
| ---------------- | ----------------------------------------------------------------------------------------------------------------- |
| `file-header`    | A comment before the file's first statement that is not the doc comment for that statement                        |
| `trailing`       | A comment on the same line as code                                                                                |
| `statement`      | Anything else in a body: narration, divider lines, comments on plain variables or statements                      |
| `contract`       | A doc comment on an interface, a type alias, or one of their members                                              |
| `exported`       | A doc comment on an exported function, class, or const                                                            |
| `internal`       | A doc comment on a function, class, or const that is not exported                                                 |
| `implementation` | A doc comment on a class that `implements` an interface, or on one of its public methods (the interface owns the doc) |

## Rules

### Position rules

| Position         | Ban                         | Require                       |
| ---------------- | --------------------------- | ----------------------------- |
| `file-header`    | `no-file-header-comments`   | `require-file-header-comments` |
| `trailing`       | `no-trailing-comments`      | none                          |
| `statement`      | `no-statement-comments`     | none                          |
| `contract`       | `no-contract-comments`      | `require-contract-comments`   |
| `exported`       | `no-exported-comments`      | `require-exported-comments`   |
| `internal`       | `no-internal-comments`      | none                          |
| `implementation` | `no-implementation-comments` | none                         |

A position has no `require-` rule when requiring a comment there would ask
for the narration the plugin exists to stop.

### Whole-file rule

| Rule          | What it does                                                                                       |
| ------------- | -------------------------------------------------------------------------------------------------- |
| `no-comments` | Bans every comment in the files it runs on, such as tests, generated code, fixtures or stories. Directives stay allowed |

### Content rules

These check what a comment says, wherever it is.

| Rule                    | What it does                                                                  |
| ----------------------- | ----------------------------------------------------------------------------- |
| `no-empty-comments`     | Bans a doc comment with no description, such as an empty `/** */` stub        |
| `no-restating-comments` | Bans a description that only repeats the name it documents (`/** Reads. */` on `read()`) |
| `no-unlinked-todo`      | Requires a `TODO` to reference an issue (`#123`) or a URL                     |
| `no-commented-out-code` | Bans a comment that parses as code                                           |

## Principles

1. **ESLint chooses the files.** Rules take no path or glob options. A
   project scopes a rule with flat config `files` and `ignores`, and sets
   `"off"`, `"warn"` or `"error"` as usual. The same rule can be an error in
   `src/**`, off in `scripts/**`, and replaced by `no-comments` in
   `**/*.test.ts`.
2. **One classifier, one owner per comment.** Every rule asks the same
   classifier which position a comment is in, so the rules cannot disagree
   about what "attached to" means, and one comment is never reported by two
   position rules. `no-comments` and the content rules are the exceptions: they
   report regardless of position.
3. **Paired names.** `no-<position>-comments` and
   `require-<position>-comments` use the same position names, so the rule
   names show what the config allows.
4. **Directives always pass.** `eslint-disable`, `@ts-expect-error`,
   `prettier-ignore`, coverage pragmas, bundler hints, triple-slash
   references and shebangs are never reported by any rule.
5. **Report only, no autofix.** Deleting a comment loses information, and
   inserting a stub satisfies a `require-` rule while saying nothing. The
   rules may later offer editor suggestions, never `--fix` changes.
6. **Defaults are options, not constants.** What counts as a contract (the
   AST node types), which comment kinds a rule considers (line, block, doc),
   and the directive list come with defaults that a project can change.
7. **Plugin and presets are separate.** The plugin exports `{ meta, rules,
   configs }`. Presets such as `recommended` and `strict` only set
   severities and file globs, and a project can use the rules without them.
8. **Messages explain the fix.** Each message says where the information
   belongs instead, such as the interface, an issue, or a clearer name. Custom
   messages, through one option shared by every rule, come later.
9. **TypeScript and JavaScript.** Positions that only exist in TypeScript
   (`contract`, `implementation`) do nothing in JavaScript files.

## Where the rules come from

| New rule                     | Source                                                                    |
| ---------------------------- | ------------------------------------------------------------------------- |
| `no-file-header-comments`    | flows `local/no-file-header`                                              |
| `no-trailing-comments`       | ESLint core `no-inline-comments`, as used in flows                        |
| `no-statement-comments`      | flows `local/no-statement-comments`                                       |
| `no-internal-comments`       | flows `local/no-non-exported-function-comments`, extended to classes and consts |
| `no-implementation-comments` | flows `local/no-class-implementation-comments` and `local/no-class-implementation-method-comments`, merged |
| `require-contract-comments`  | flows `jsdoc/require-jsdoc` and `jsdoc/require-description` scoped to `CONTRACT_CONTEXTS` |
| `no-empty-comments`          | flows `jsdoc/require-description`                                         |
| `no-restating-comments`      | flows `jsdoc/informative-docs`                                            |
| `no-unlinked-todo`           | eslint-plugin-agents `@mathewtrivett/comments/no-unlinked-todo`            |
| Classifier                   | flows `rules/comment-taxonomy.js`                                         |

## Example

```js
// eslint.config.js
import agentComments from "eslint-agent-comments";

export default [
  {
    files: ["src/**/*.ts"],
    plugins: { "agent-comments": agentComments },
    rules: {
      "agent-comments/no-file-header-comments": "error",
      "agent-comments/no-trailing-comments": "error",
      "agent-comments/no-statement-comments": "error",
      "agent-comments/no-internal-comments": "error",
      "agent-comments/no-implementation-comments": "error",
      "agent-comments/require-contract-comments": "error",
      "agent-comments/no-empty-comments": "error",
      "agent-comments/no-unlinked-todo": "warn",
    },
  },
  {
    files: ["**/*.test.ts", "**/*.stories.tsx"],
    plugins: { "agent-comments": agentComments },
    rules: { "agent-comments/no-comments": "error" },
  },
];
```

## Open questions

- Package name: `eslint-plugin-agent-comments` follows ESLint's naming
  convention and gives the prefix `agent-comments/` automatically. A bare
  `eslint-agent-comments` needs users to choose the prefix themselves.
- Whether `no-unlinked-todo` should be generalised to any marker
  (`TODO`, `FIXME`, `HACK`) with a configurable list.
- Whether `require-exported-comments` belongs in `recommended`, or only in
  `strict`.
- Whether `no-commented-out-code` is reliable enough without type
  information, or should be left to existing plugins.
