# Design

The reasoning behind the rules. Each rule's page in [docs/rules](rules) is the reference, and the [README](../README.md) shows how to configure them.

## What the plugin does

It bans comments by what they are on. Agents, and people, write comments that repeat the code, narrate it, or go stale. A project decides which comments it allows, file set by file set, and bans the rest.

The plugin only bans. Requiring JSDoc, and checking what it says, is `eslint-plugin-jsdoc`'s job.

## Targets

Every comment has exactly one target:

- a **declaration** it sits directly above: a function, module-level variable, class, class member, enum, enum member, type (interface or type alias), type member or namespace;
- otherwise a **position**: trailing (on a line with code), file header (before the first statement), or statement (anything else).

Each target has one rule, `no-<target>-comments`. Declarations that hold members come in pairs, one rule for the declaration and one for its members: classes, enums and types. Interfaces and type aliases share the type rules, because both declare a shape and are largely interchangeable; the `interface` and `typeAlias` kinds tell them apart. `no-comments` bans every comment in a file, or the comments on and in the nodes its `contexts` selectors match.

## Ignored traits

A declaration rule bans every comment on its declarations except those its `ignores` option lists by trait: `exported`, `implements`, `static`, an accessibility, and a kind. A trait prefixed with `!` matches declarations without it. A kind always describes the declaration the comment is on. A member takes `exported` and `implements` from the declaration it belongs to, and an object type written outside an interface or type alias takes `exported` from the module-level declaration it is written in. A rule accepts only the traits its declarations have, and a comment on a declaration with any listed trait is ignored. `no-comments` takes `ignores` too, with every trait, so the common case fits on one line (`ignores: ["exported"]`); the declaration rules stay for configs that treat each kind of declaration differently. Traits belong to declarations only: file headers, trailing comments and statement comments have none, so `!exported` cannot ignore the comments in a function body.

The first version had include filters instead: booleans such as `exported: false` and lists such as `accessibility: ["public"]`, combined with AND. A ban rule is configured by its exceptions, and `ignores: ["exported"]` says the exception directly where `exported: false` asked the reader to invert it. ESLint calls what a config leaves out `ignores`, and the traits are TypeScript's and typescript-eslint's names (`exported` is a `naming-convention` modifier). Neither names the opposite of a trait, such as "not exported" or "has no `implements` clause", so `!` negates any trait instead of the plugin coining a name for each: `!implements` says everything `implements: true` did.

Earlier drafts had rules for ideas that cut across declarations, such as "not exported" and "implements an interface". Those are now traits, so each idea has one name, and every declaration kind can be targeted on its own.

## Principles

1. **ESLint chooses the files.** Rules take no path options. A project scopes them with flat config `files` and `ignores`, and sets `"off"`, `"warn"` or `"error"` as usual.
2. **One target per comment.** One classifier decides every comment's target, so the target rules never disagree about what a comment is on, and never report the same comment twice.
3. **Attachment follows `eslint-plugin-jsdoc`.** A comment is on a declaration when it sits directly above it, on its own line, with no blank line in between. The same test applies to `//`, `/* */` and `/** */` comments.
4. **Directives always pass.** Comments that tools read are never reported. A project can add its own with the `directives` setting.
5. **Report only, no autofix.** Deleting a comment loses what it says.
6. **Standard ESLint concepts.** Places are AST node types and selectors; comment types follow ESLint's `Line` and `Block`, with `jsdoc` as `eslint-plugin-jsdoc` defines it; traits use the names TypeScript and typescript-eslint use (`exported`, `implements`, `static`, accessibilities and kinds); shared definitions live in `settings`; `contexts` takes the shape `eslint-plugin-jsdoc` uses.
7. **Presets come from usage.** The plugin ships rules only. A `recommended` set will be added once real configurations show which combinations projects use.
8. **TypeScript and JavaScript.** Targets that only exist in TypeScript, such as interfaces and enums, never match in JavaScript.

## Approaches considered

| Approach                                            | Severity per target | Config blocks combine                  | Project-defined targets                                                         |
| --------------------------------------------------- | ------------------- | -------------------------------------- | ------------------------------------------------------------------------------- |
| One rule with a list of targets as an option        | No                  | No: a later block replaces the options | Yes                                                                             |
| A factory that creates rules per target             | Yes                 | Yes                                    | Yes, but rule names depend on config, so docs and editor types cannot list them |
| **A rule per target, with ignored traits (chosen)** | Yes                 | Yes                                    | Through `no-comments` selectors                                                 |

The limit of the chosen approach: because a rule is configured once per file and a comment is ignored when its declaration has any listed trait, it cannot ignore comments only where two traits meet, such as the public members of exported classes. `no-comments` with `contexts` covers those cases.

## Out of scope

- Requiring comments, and checking a comment's content or tags: `eslint-plugin-jsdoc`.
- Checking what a comment says, such as a `TODO` without an issue link, or commented-out code.
