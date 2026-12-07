# Design

The reasoning behind the rules. Each rule's page in [docs/rules](rules) is the reference, and the [README](../README.md) shows how to configure them.

## What the plugin does

It bans comments by what they are on. Agents, and people, write comments that repeat the code, narrate it, or go stale. A project decides which comments it allows, file set by file set, and bans the rest.

The plugin only bans. Requiring JSDoc, and checking what it says, is `eslint-plugin-jsdoc`'s job.

## Targets

Every comment that is not a directive has exactly one target, decided in this order:

1. **A declaration**, when the comment is attached to it: it starts its own line directly above the declaration, or above its decorators or `export`, with no blank line in between. Several comments stacked that way are all attached. The declarations are functions (including `declare function` and variables that hold a function), module-level variables, classes (including class expressions), class members, enums, enum members, types (interfaces and type aliases), type members (including the members of object types written inline) and namespaces (including `declare module` and `declare global`).
2. **Trailing**, when the comment shares a line with code.
3. **File header**, when it comes before the file's first statement.
4. **Statement**, for everything else: comments in bodies, between statements, and on code that is not a declaration.

Each target has one rule, `no-<target>-comments`. Declarations that hold members come in pairs, one rule for the declaration and one for its members: classes, enums and types. Interfaces and type aliases share the type rules, because both declare a shape and are largely interchangeable; the `interface` and `typeAlias` kinds tell them apart.

`no-comments` stands apart from the targets. It bans every comment, or, with `contexts`, the comments in the nodes that ESLint selectors match and the comments attached to them, by the same attachment rule as declarations. It can report a comment a target rule also reports.

## Ignored traits

Every rule but `no-file-header-comments`, `no-trailing-comments` and `no-statement-comments` takes `ignores`, a list of traits. A comment on a declaration with any listed trait is ignored, and the rest are reported. A trait prefixed with `!` matches declarations without it.

The traits are:

- `exported`: the module exports the declaration, with `export`, `export default`, or later with `export { name }`, `export default name` or `export =`. A member takes it from the class, enum, interface or type alias it belongs to. A class expression takes it from the variable it is assigned to. An object type written outside an interface or type alias takes it from the module-level function, variable or class it is written in.
- `implements`: the class has an `implements` clause. A class member takes it from its class.
- `static`, and the accessibilities `public`, `protected` and `private`: class members only. A member with no modifier is `public`, and a `#private` member is `private`.
- A kind: of variable (`const`, `let`, `var`), type (`interface`, `typeAlias`), class member (`constructor`, `method`, `get`, `set`, `property`) or type member (`property`, `method`, `get`, `set`, `call`, `construct`, `index`). A kind always describes the declaration the comment is on.

A declaration rule accepts only the traits its declarations have. `no-comments` accepts every trait, so a kind matches wherever it appears: `method` is a class method and an interface method alike. Traits belong to declarations only: file headers, trailing comments and statement comments have none, so `ignores` never leaves them out, and `!exported` cannot ignore the comments in a function body.

A ban rule is configured by its exceptions, so the option lists them: `ignores: ["exported"]` says the exception directly, where an include filter such as `exported: false` would ask the reader to invert it. ESLint calls what a config leaves out `ignores`, and the traits are TypeScript's and typescript-eslint's names (`exported` is a `naming-convention` modifier). Neither names the opposite of a trait, such as "not exported" or "has no `implements` clause", so `!` negates any trait instead of the plugin coining a name for each.

Ideas that cut across declarations, such as "exported" and "implements an interface", are traits rather than rules of their own, so each idea has one name, and every declaration kind can be targeted on its own.

## Messages

A lint message is feedback at the moment of writing. A coding agent reads it in its tool output and acts on it in its next edit, and a person sees it in their editor as they type. A generic "remove this comment" tells either of them what is wrong but not what to do. A message that names the project's own convention, such as where the docs belong or which name should carry the meaning, turns the report into an instruction that fits the codebase, so the fix is right the first time rather than the comment being deleted or reworded.

Each target rule's own message says what to do instead of the comment: make the name say it, or document the interface. Every rule takes `message`, which replaces its own, so a project can point to its conventions. On `no-comments`, a `contexts` entry can carry its own `message`, which takes precedence for the comments that entry matches; when a comment matches several entries, the first entry's message is used, and `message` covers the rest.

## Principles

1. **ESLint chooses the files.** Rules take no path options. A project scopes them with flat config `files` and `ignores`, and sets `"off"`, `"warn"` or `"error"` as usual.
2. **One target per comment.** One classifier decides every comment's target, so the target rules never disagree about what a comment is on, and never report the same comment twice.
3. **Attachment follows `eslint-plugin-jsdoc`.** A comment is on a declaration when it starts its own line directly above it, as `eslint-plugin-jsdoc` attaches JSDoc. The same test applies to `//`, `/* */` and `/** */` comments.
4. **Directives always pass.** Comments that tools read are never reported, by any rule. A project can add its own with the `directives` setting. JSDoc that carries types is how TypeScript reads JavaScript, so `keepJSDocTypes` lets it pass too; a project turns it on for those files with `files`.
5. **Fixing follows ESLint.** Rules that can fix declare it, and `--fix` applies it. Only statement and trailing comments are fixed, and only where removal cannot change the code: never JSDoc, JSX containers, comments with code after them, block comments that span lines between code, comments below a next-line directive, comments within the lines an `ignore next N` directive covers, or a comment that is the only content of a block, a function or class body, a `switch` body, a namespace block, or an object or array literal. Comments on declarations and file headers are only suggested, because they may document something.
6. **Standard ESLint concepts.** `no-comments` selects nodes with ESLint selectors, and `contexts` takes the shape `eslint-plugin-jsdoc` uses. Comment types follow ESLint's `Line` and `Block`, with `jsdoc` as `eslint-plugin-jsdoc` defines it. Traits use TypeScript's and typescript-eslint's names. Plugin-wide configuration, the `directives` list and `keepJSDocTypes`, lives in `settings["agent-comments"]`.
7. **Two presets.** `recommended` bans file headers, comments in bodies, trailing comments and comments on declarations a module does not export, so only the exported contract keeps its comments. `strict` bans every comment. Other combinations are configured rule by rule.
8. **TypeScript and JavaScript.** Targets that only exist in TypeScript, such as interfaces and enums, never match in JavaScript. A JavaScript class never has `implements`, and its members are `public` unless they are `#private`.

## Approaches considered

| Approach                                            | Severity per target | Config blocks combine                  | Project-defined targets                                                         |
| --------------------------------------------------- | ------------------- | -------------------------------------- | ------------------------------------------------------------------------------- |
| One rule with a list of targets as an option        | No                  | No: a later block replaces the options | Yes                                                                             |
| A factory that creates rules per target             | Yes                 | Yes                                    | Yes, but rule names depend on config, so docs and editor types cannot list them |
| **A rule per target, with ignored traits (chosen)** | Yes                 | Yes                                    | Through `no-comments` selectors                                                 |

The limit of the chosen approach: a rule is configured once per file, and a comment is ignored when its declaration has any listed trait, so `ignores` cannot ignore comments only where two traits meet, such as the public members of exported classes. A `no-comments` selector can: it reports the comments on and in every class member except the public members of exported classes.

```js
"agent-comments/no-comments": ["error", {
  contexts: [
    "ClassBody > :not(ExportNamedDeclaration > ClassDeclaration > ClassBody > :not([accessibility='private'], [accessibility='protected']))",
  ],
}]
```

## Out of scope

- Requiring comments, and checking a comment's content or tags: `eslint-plugin-jsdoc`.
- Checking what a comment says, such as a `TODO` without an issue link, or commented-out code.
