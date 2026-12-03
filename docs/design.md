# Rules and principles

Status: the reasoning behind the rules. Each rule's own page in
[docs/rules](rules) is the reference.

## What the plugin does

It bans comments in the places where they tend to repeat the code, narrate
it, or go stale. Agents, and people, write these comments readily. A project
chooses which places to ban in which files, with ESLint's usual `files`,
`ignores` and severities.

The plugin only bans. Requiring a doc comment, and checking what a doc
comment says, is left to
[`eslint-plugin-jsdoc`](https://github.com/gajus/eslint-plugin-jsdoc) (see
[Using it with eslint-plugin-jsdoc](#using-it-with-eslint-plugin-jsdoc)).

## Rules

### Place rules

Every comment in a file belongs to at most one of these places, so no two
place rules report the same comment. A comment that belongs to none of them,
such as a doc comment on an interface or an exported function, is never
reported by a place rule.

| Rule                         | Reports                                                                                                              |
| ---------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `no-file-header-comments`    | A comment before the file's first statement that is not the doc comment for that statement                           |
| `no-trailing-comments`       | A comment on the same line as code                                                                                   |
| `no-statement-comments`      | Narration, divider lines, and comments inside function bodies or on plain statements                                 |
| `no-internal-comments`       | A doc comment on a function, class or const that is not exported                                                     |
| `no-implementation-comments` | A doc comment on a class that `implements` an interface, or on one of its public methods: the interface owns the doc |

### Selector rule

| Rule          | Reports                                                                                                                                          |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `no-comments` | With no options, every comment in the file, for tests, fixtures, stories or generated code. Given selectors, only comments on the matching nodes |

`no-comments` covers any place the place rules do not. Its `contexts`
option takes [ESLint selectors](https://eslint.org/docs/latest/extend/selectors)
in the shape `eslint-plugin-jsdoc` uses: a selector string, or an object with
`context` and an optional `message`.

```js
"agent-comments/no-comments": ["error", {
  contexts: [
    {
      context: "ExportNamedDeclaration > TSTypeAliasDeclaration",
      message: "Name the type so it needs no comment.",
    },
  ],
}],
```

### Comment types

Every rule takes a `commentTypes` option. `line` (`//`) and `block` (`/* */`)
follow ESLint's `Line` and `Block` comment types; `jsdoc` (`/** */`) is a block
comment that opens with exactly `/**`, as `eslint-plugin-jsdoc` defines it, and
`block` excludes it. The default is all three. For example, to ban JSDoc in
scripts but allow `//` notes:

```js
{
  files: ["scripts/**"],
  rules: { "agent-comments/no-comments": ["error", { commentTypes: ["jsdoc"] }] },
}
```

### Settings

Definitions every rule shares live in ESLint's shared `settings`, under
`settings["agent-comments"]`, as `eslint-plugin-jsdoc` keeps its own under
`settings.jsdoc`:

- `contracts`: selectors for the nodes whose JSDoc documents a contract.
- `directives`: patterns for further comments that tools read.

## Principles

1. **ESLint chooses the files.** Rules take no path or glob options. A
   project scopes a rule with flat config `files` and `ignores`, and sets
   `"off"`, `"warn"` or `"error"` as usual.
2. **One classifier, one owner per comment.** Every place rule asks the same
   classifier which place a comment is in, so the rules cannot disagree about
   what "attached to" means, and a comment is reported by at most one place
   rule. `no-comments` can overlap them, as `no-restricted-syntax` can overlap
   other rules.
3. **Common places are fixed rules; anything else is a selector.** Fixed
   rules give each place its own severity and combine across config blocks.
   Selectors cover the places a project defines itself.
4. **Directives always pass.** `eslint-disable`, `@ts-expect-error`,
   `prettier-ignore`, coverage pragmas, bundler hints, triple-slash
   references and shebangs are never reported.
5. **Report only, no autofix.** Deleting a comment loses information. Rules
   may later offer editor suggestions, never `--fix` changes.
6. **Defaults are options, not constants.** Comment types, the directive
   list and what counts as a contract have defaults that a project can
   change.
7. **Plugin and presets are separate.** The plugin exports `{ meta, rules,
configs }`. Presets only set severities; projects choose the files.
8. **Messages explain where the information belongs instead**, such as the
   interface, an issue, or a clearer name. `no-comments` takes a message per
   selector; the other rules may take custom messages later.
9. **Standard ESLint concepts.** Files come from flat config, places from
   selectors, comment types from ESLint's `Line` and `Block`, shared
   definitions from `settings`, and option names from `eslint-plugin-jsdoc`
   where it already has one.
10. **TypeScript and JavaScript.** `no-implementation-comments` does nothing in
    JavaScript files.

## Using it with eslint-plugin-jsdoc

The two plugins do different jobs and work together:

- This plugin bans comments by place. `eslint-plugin-jsdoc` never reports a
  comment for where it is, and ignores `//` and `/* */` comments.
- `jsdoc/require-jsdoc` requires doc comments where a project wants them,
  such as interfaces and exported functions. Turn off its `FunctionDeclaration`
  default, which requires docs on functions `no-internal-comments` bans, and
  its fixer, which inserts empty stubs:

  ```js
  "jsdoc/require-jsdoc": ["error", {
    require: { FunctionDeclaration: false },
    contexts: ["TSInterfaceDeclaration", "TSTypeAliasDeclaration", "TSPropertySignature", "TSMethodSignature"],
    enableFixer: false,
  }],
  ```

- `jsdoc/no-blank-blocks`, `jsdoc/require-description` and
  `jsdoc/informative-docs` check the doc comments that remain.
- This plugin finds a comment's node with `@es-joy/jsdoccomment`, the library
  `eslint-plugin-jsdoc` uses, so both agree on which node a doc comment
  belongs to. `eslint-plugin-jsdoc` itself is not a dependency.

## Example

```js
// eslint.config.js
import agentComments from "eslint-plugin-agent-comments";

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
    },
  },
  {
    files: ["**/*.test.ts", "**/*.stories.tsx"],
    plugins: { "agent-comments": agentComments },
    rules: { "agent-comments/no-comments": "error" },
  },
];
```

## Approaches considered

| Approach                                      | Severity per place    | Config blocks combine                  | Project-defined places                                                          |
| --------------------------------------------- | --------------------- | -------------------------------------- | ------------------------------------------------------------------------------- |
| One fixed rule per place                      | Yes                   | Yes                                    | No                                                                              |
| One rule with a list of places as an option   | No                    | No: a later block replaces the options | Yes                                                                             |
| A factory that creates rules per place        | Yes                   | Yes                                    | Yes, but rule names depend on config, so docs and editor types cannot list them |
| **Fixed rules plus a selector rule (chosen)** | Yes, for fixed places | Yes, for fixed places                  | Yes                                                                             |

## Out of scope

- Requiring comments, and checking a doc comment's content or tags:
  `eslint-plugin-jsdoc`.
- Checking what a comment says, such as a `TODO` without an issue link or
  commented-out code. These may suit a separate plugin.
