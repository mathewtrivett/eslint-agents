# eslint-plugin-agent-comments

ESLint rules to control comment bloat.

Each rule bans the comments on one kind of thing: file headers, trailing comments, narration inside function bodies, or a kind of declaration, from functions and variables to class members, enums and type members. Agents, and people, write these comments readily, and they repeat the code or go stale.

A rule's `ignores` option leaves out declarations by trait, such as the ones a module exports, or classes that do not implement an interface. You choose the rules for each set of files with ESLint's usual `files`, `ignores` and severities. To require JSDoc, or check what it says, use [`eslint-plugin-jsdoc`](https://github.com/gajus/eslint-plugin-jsdoc) alongside it.

## Quick start

```sh
npm install --save-dev eslint eslint-plugin-agent-comments
```

Requires ESLint 9 or 10 with flat config, and Node `^22.13.0 || >=24`.

```js
// eslint.config.js
import agentComments from "eslint-plugin-agent-comments";

export default [agentComments.configs.recommended];
```

## Why this exists

Agents love writing code. They also love writing comments.

> Comments are a liability.
>
> — [Lauren Tan](https://www.youtube.com/watch?v=O_zcc6Xl12g&t=419s)

- Comments count towards token usage.
- Comments can go stale.
- Sometimes agents will read the comments and skip the code.

## Results

In a [comparison we ran](https://github.com/mathewtrivett/eslint-agents/tree/e8f4e89e88cc88c647a8eb07b02150dc6769edd8/bench) on 2026-12-04, we gave Claude Sonnet six coding tasks on a small TypeScript project and counted the comments it added. Six runs of each setup:

| Setup                                                                                                                                                       | Comments added, median (lowest–highest) |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------: |
| No comment rules                                                                                                                                            |                              12 (10–14) |
| The comment rules in a config the agent can read, no hook                                                                                                   |                              8.5 (5–11) |
| The comment rules, checked after every edit by [`eslint-agents-hook`](https://github.com/mathewtrivett/eslint-agents/tree/main/packages/eslint-agents-hook) |                               3.5 (2–5) |

Every run passed its tests, lint and typecheck. With the hook, runs cost about 3% more. The setup and full results are in [bench/results/2026-12-04-sonnet](https://github.com/mathewtrivett/eslint-agents/tree/e8f4e89e88cc88c647a8eb07b02150dc6769edd8/bench/results/2026-12-04-sonnet), in the repository's history.

## Usage

### Configurations

| Configuration | What it bans                                                                                                                                                 |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `recommended` | File headers, comments in bodies, trailing comments, and comments on declarations the module does not export. Only the exported contract keeps its comments. |
| `strict`      | Every comment (`no-comments`).                                                                                                                               |

Licence headers marked `@license`, `@preserve` or `/*!` are directives, so neither configuration reports them.

Each registers the plugin, so it needs no `plugins` entry:

```js
// eslint.config.js
import { defineConfig } from "eslint/config";
import agentComments from "eslint-plugin-agent-comments";

export default defineConfig(
  { files: ["src/**/*.ts"], extends: [agentComments.configs.recommended] },
  { files: ["**/*.test.ts"], extends: [agentComments.configs.strict] },
);
```

### Choosing rules

To choose the rules yourself, register the plugin and turn them on. This configuration allows JSDoc only on the contract a module offers (its exports, its interfaces and types, and the classes and members that are not already documented by an interface) and bans every comment in tests:

```js
// eslint.config.js
import { defineConfig } from "eslint/config";
import agentComments from "eslint-plugin-agent-comments";

export default defineConfig(
  {
    files: ["src/**/*.ts"],
    plugins: { "agent-comments": agentComments },
    rules: {
      "agent-comments/no-file-header-comments": "error",
      "agent-comments/no-trailing-comments": "error",
      "agent-comments/no-statement-comments": "error",
      "agent-comments/no-function-comments": ["error", { ignores: ["exported"] }],
      "agent-comments/no-variable-comments": ["error", { ignores: ["exported"] }],
      "agent-comments/no-class-comments": ["error", { ignores: ["!implements"] }],
      "agent-comments/no-class-member-comments": [
        "error",
        { ignores: ["!implements", "protected", "private", "static"] },
      ],
    },
  },
  {
    files: ["**/*.test.ts"],
    plugins: { "agent-comments": agentComments },
    rules: { "agent-comments/no-comments": "error" },
  },
);
```

## Rules

<!-- begin auto-generated rules list -->

💼 Configurations enabled in.\
✅ Set in the `recommended` configuration.\
🔒 Set in the `strict` configuration.\
🔧 Automatically fixable by the [`--fix` CLI option](https://eslint.org/docs/user-guide/command-line-interface#--fix).\
💡 Manually fixable by [editor suggestions](https://eslint.org/docs/latest/use/core-concepts#rule-suggestions).

| Name                                                               | Description                                                                                | 💼  | 🔧  | 💡  |
| :----------------------------------------------------------------- | :----------------------------------------------------------------------------------------- | :-- | :-- | :-- |
| [no-class-comments](docs/rules/no-class-comments.md)               | Disallow comments on classes                                                               | ✅  |     | 💡  |
| [no-class-member-comments](docs/rules/no-class-member-comments.md) | Disallow comments on class members                                                         | ✅  |     | 💡  |
| [no-comments](docs/rules/no-comments.md)                           | Disallow every comment, or the comments on and in the nodes that `contexts` selects        | 🔒  | 🔧  | 💡  |
| [no-enum-comments](docs/rules/no-enum-comments.md)                 | Disallow comments on enums                                                                 | ✅  |     | 💡  |
| [no-enum-member-comments](docs/rules/no-enum-member-comments.md)   | Disallow comments on enum members                                                          | ✅  |     | 💡  |
| [no-file-header-comments](docs/rules/no-file-header-comments.md)   | Disallow a comment before the file's first statement that is not attached to a declaration | ✅  |     | 💡  |
| [no-function-comments](docs/rules/no-function-comments.md)         | Disallow comments on functions                                                             | ✅  |     | 💡  |
| [no-namespace-comments](docs/rules/no-namespace-comments.md)       | Disallow comments on namespaces and module declarations                                    | ✅  |     | 💡  |
| [no-statement-comments](docs/rules/no-statement-comments.md)       | Disallow a comment inside a body or on code that is not a declaration                      | ✅  | 🔧  | 💡  |
| [no-trailing-comments](docs/rules/no-trailing-comments.md)         | Disallow a comment on the same line as code                                                | ✅  | 🔧  | 💡  |
| [no-type-comments](docs/rules/no-type-comments.md)                 | Disallow comments on interfaces and type aliases                                           | ✅  |     | 💡  |
| [no-type-member-comments](docs/rules/no-type-member-comments.md)   | Disallow comments on members of interfaces and type literals                               | ✅  |     | 💡  |
| [no-variable-comments](docs/rules/no-variable-comments.md)         | Disallow comments on module-level variables                                                | ✅  |     | 💡  |

<!-- end auto-generated rules list -->

## Recipes

Each recipe is a config block to add to `eslint.config.js`, with `agentComments` imported as in [Usage](#usage). Combine them, and narrow each with `files` and `ignores`.

### No narration in function bodies

Ban comments inside bodies and at the end of lines, and leave comments on declarations alone:

```js
{
  files: ["src/**/*.ts"],
  plugins: { "agent-comments": agentComments },
  rules: {
    "agent-comments/no-statement-comments": "error",
    "agent-comments/no-trailing-comments": "error",
  },
}
```

### No comments except on exports

The shortest strict setup: ban every comment, and keep those on exported declarations and their members, which are a module's contract:

```js
{
  files: ["src/**/*.ts"],
  plugins: { "agent-comments": agentComments },
  rules: { "agent-comments/no-comments": ["error", { ignores: ["exported"] }] },
}
```

File headers, narration in bodies and trailing comments are reported too. A member of an exported class keeps its comments whatever its accessibility; use `no-class-member-comments` for that.

### A kind on every declaration, or on one

On `no-comments`, a kind matches wherever it appears. This keeps comments on methods only, and `"method"` is a class method and an interface method alike:

```js
{
  files: ["src/**/*.ts"],
  plugins: { "agent-comments": agentComments },
  rules: { "agent-comments/no-comments": ["error", { ignores: ["method"] }] },
}
```

To keep comments on an interface's methods, which describe the contract, but not on the class methods that implement them, use the declaration rules: each covers one kind of declaration, so `"method"` on `no-type-member-comments` means interface and type methods only:

```js
{
  files: ["src/**/*.ts"],
  plugins: { "agent-comments": agentComments },
  rules: {
    "agent-comments/no-file-header-comments": "error",
    "agent-comments/no-trailing-comments": "error",
    "agent-comments/no-statement-comments": "error",
    "agent-comments/no-function-comments": "error",
    "agent-comments/no-variable-comments": "error",
    "agent-comments/no-class-comments": "error",
    "agent-comments/no-class-member-comments": "error",
    "agent-comments/no-enum-comments": "error",
    "agent-comments/no-enum-member-comments": "error",
    "agent-comments/no-type-comments": "error",
    "agent-comments/no-type-member-comments": ["error", { ignores: ["method"] }],
    "agent-comments/no-namespace-comments": "error",
  },
}
```

Turning on every declaration rule, with options on the ones that need them, bans the same comments as `no-comments` and lets each kind of declaration differ.

### Document only what a module exports

The same idea, one declaration kind at a time, leaving file headers and comments in bodies to other rules. Each line can take its own severity and traits:

```js
{
  files: ["src/**/*.ts"],
  plugins: { "agent-comments": agentComments },
  rules: {
    "agent-comments/no-function-comments": ["error", { ignores: ["exported"] }],
    "agent-comments/no-variable-comments": ["error", { ignores: ["exported"] }],
    "agent-comments/no-class-comments": ["error", { ignores: ["exported"] }],
    "agent-comments/no-enum-comments": ["error", { ignores: ["exported"] }],
    "agent-comments/no-enum-member-comments": ["error", { ignores: ["exported"] }],
    "agent-comments/no-type-comments": ["error", { ignores: ["exported"] }],
    "agent-comments/no-type-member-comments": ["error", { ignores: ["exported"] }],
  },
}
```

A parameter's object type belongs to the function it is written in, so the options of an exported function can be documented too.

### Document the interface, not the implementation

When a class implements an interface, the interface documents it. Ban comments on such classes and on the members that implement the interface, and keep them for the constructor, static members, members the class keeps to itself, and classes with no interface:

```js
{
  files: ["src/**/*.ts"],
  plugins: { "agent-comments": agentComments },
  rules: {
    "agent-comments/no-class-comments": ["error", { ignores: ["!implements"] }],
    "agent-comments/no-class-member-comments": [
      "error",
      { ignores: ["!implements", "constructor", "static", "protected", "private"] },
    ],
  },
}
```

### JSDoc only on declarations

Allow `/** */` on declarations and ban `//` and `/* */` there, so whatever is written is a doc comment editors show:

```js
{
  files: ["src/**/*.ts"],
  plugins: { "agent-comments": agentComments },
  rules: {
    "agent-comments/no-function-comments": ["error", { commentTypes: ["line", "block"] }],
    "agent-comments/no-variable-comments": ["error", { commentTypes: ["line", "block"] }],
    "agent-comments/no-class-comments": ["error", { commentTypes: ["line", "block"] }],
    "agent-comments/no-class-member-comments": ["error", { commentTypes: ["line", "block"] }],
    "agent-comments/no-type-comments": ["error", { commentTypes: ["line", "block"] }],
    "agent-comments/no-type-member-comments": ["error", { commentTypes: ["line", "block"] }],
  },
}
```

### No comments on private members

A private member's name and body are only read beside the class that uses it:

```js
{
  files: ["src/**/*.ts"],
  plugins: { "agent-comments": agentComments },
  rules: {
    "agent-comments/no-class-member-comments": ["error", { ignores: ["!private"] }],
  },
}
```

### No comments in tests

A test's name says what it checks:

```js
{
  files: ["**/*.test.ts", "**/*.spec.ts"],
  plugins: { "agent-comments": agentComments },
  rules: { "agent-comments/no-comments": "error" },
}
```

### Keep comments that cite a ticket

Keep TODOs that name a ticket in every rule with the `allow` setting, and let comments in function bodies give a reason when they start with a ticket ID. A rule that sets its own `allow` uses it instead of the setting: `no-statement-comments` lists `ticketedTodo` again to keep it, and `no-trailing-comments` passes `[]` so it keeps nothing. Rules that don't set `allow` use the setting, so you only need `[]` to stop one rule using it:

```js
const ticketedTodo = "^TODO\\([A-Z]+-\\d+\\)";

{
  files: ["src/**/*.ts"],
  extends: [agentComments.configs.recommended],
  settings: { "agent-comments": { allow: [ticketedTodo] } },
  rules: {
    "agent-comments/no-statement-comments": ["error", { allow: [ticketedTodo, "^[A-Z]+-\\d+:"] }],
    "agent-comments/no-trailing-comments": ["error", { allow: [] }],
  },
}
```

This keeps both comments in:

```ts
function toMinorUnits(order: Order): number {
  // TODO(PAY-123) Remove once every client sends the currency.
  const currency = order.currency ?? "GBP";
  // PAY-412: the gateway rounds amounts down, so add a penny
  // before converting to minor units.
  return convert(order.total + 0.01, currency);
}
```

A bare `// TODO` is still reported, and so is a TODO at the end of a line. Tell agents the form you accept in the rule's `message`, so they rewrite a comment rather than only delete it.

### Custom messages

Give the feedback your codebase needs: an agent fixing a reported comment follows the message, so say where the information should go instead.

Every rule takes `message`, which replaces its own:

```js
{
  files: ["src/**/*.ts"],
  plugins: { "agent-comments": agentComments },
  rules: {
    "agent-comments/no-function-comments": ["error", {
      ignores: ["exported"],
      message: "Only exported functions are documented. Make this one's name say it.",
    }],
    "agent-comments/no-trailing-comments": ["error", { message: "Name the value instead." }],
  },
}
```

`no-comments` can also give each selector in `contexts` its own message. When a comment matches several entries, the first one's message is used, and `message` covers the comments no entry gives one to:

```js
{
  files: ["**/*.test.ts"],
  plugins: { "agent-comments": agentComments },
  rules: {
    "agent-comments/no-comments": ["error", {
      contexts: [
        { context: "CallExpression[callee.name=/^(it|test)$/]", message: "Put what the test checks in its name." },
        { context: "CallExpression[callee.name='describe']", message: "Put what the tests share in the describe name." },
        "Program",
      ],
      message: "Tests need no comments.",
    }],
  },
}
```

A comment is matched by a selector when it sits inside the node, or is attached to it the way comments attach to declarations: on its own line directly above, with no blank line in between. So a comment above or inside an `it(...)` call gets the first message, and a file header separated from the first `describe(...)` by a blank line gets the fallback. `ignores` works alongside `contexts`, so the same entries can leave out exported declarations.

### A file header only where one is needed

Ban file headers everywhere but a package's entry point, which may introduce it. Licence headers (`/*!`, `@license`) are directives and are never reported:

```js
{
  files: ["src/**/*.ts"],
  ignores: ["src/index.ts"],
  plugins: { "agent-comments": agentComments },
  rules: { "agent-comments/no-file-header-comments": "error" },
}
```

### No comments except on a package's public types

The strictest setup, which this repository uses on itself: ban every comment, then, in the one file that holds the types a package exports, allow comments on types and type members so their docs reach users' editors through the `.d.ts`:

```js
{
  plugins: { "agent-comments": agentComments },
  rules: { "agent-comments/no-comments": "error" },
},
{
  files: ["src/options.ts"],
  rules: {
    "agent-comments/no-comments": "off",
    "agent-comments/no-file-header-comments": "error",
    "agent-comments/no-trailing-comments": "error",
    "agent-comments/no-statement-comments": "error",
    "agent-comments/no-function-comments": "error",
    "agent-comments/no-variable-comments": "error",
    "agent-comments/no-class-comments": "error",
    "agent-comments/no-class-member-comments": "error",
    "agent-comments/no-enum-comments": "error",
    "agent-comments/no-enum-member-comments": "error",
    "agent-comments/no-namespace-comments": "error",
  },
}
```

## How comments are matched

Every comment has exactly one target, so no two target rules report the same comment:

1. A comment directly above a declaration, or above its decorators or `export`, on its own line with no blank line in between, is on that declaration. This is how `eslint-plugin-jsdoc` attaches JSDoc, applied to every comment type.
2. Otherwise, a comment that shares a line with code is trailing. A JSX comment alone in its braces, such as `{/* note */}`, is judged by the line the braces are on, so on a line of its own it is a statement comment.
3. Otherwise, a comment before the file's first statement is a file header.
4. Anything else is a statement comment.

`no-comments` is the exception: it reports by selector, so it can overlap the other rules.

### Built-in directives

Directives are never reported. These are built in, so there is no need to add them to the `directives` setting. Each matches at the start of a comment's text, after any leading `*` and whitespace, and is case-sensitive, except the `no-fallthrough` and `default-case` comments, which ignore case and, for `falls through`, may be anywhere in the comment. Shebangs (`#!/usr/bin/env node`) are directives too.

| For                                       | Comments                                                                                                                                                                                                  |
| ----------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ESLint                                    | `/* eslint-disable */`, `// eslint-disable-next-line`, `/* eslint-enable */`, `/* eslint-env node */`, `/* eslint semi: "error" */`, `/* global window */`, `/* globals window */`, `/* exported main */` |
| ESLint's `no-fallthrough`, `default-case` | `// falls through`, `// fallthrough`, `// no default`                                                                                                                                                     |
| TypeScript                                | `// @ts-expect-error`, `// @ts-ignore`, `// @ts-nocheck`, `// @ts-check`, `/// <reference types="node" />`, `/// <amd-module name="a" />`, `/// <amd-dependency path="a" />`                              |
| Prettier, dprint, Biome                   | `// prettier-ignore`, `// dprint-ignore`, `// biome-ignore lint: reason`                                                                                                                                  |
| oxlint                                    | `// oxlint-disable`, `// oxlint-disable-next-line`, `// oxlint-enable`                                                                                                                                    |
| Deno                                      | `// deno-lint-ignore`                                                                                                                                                                                     |
| Coverage                                  | `/* istanbul ignore next */`, `/* c8 ignore next 3 */`, `/* v8 ignore start */`                                                                                                                           |
| Bundlers                                  | `/* webpackChunkName: "a" */`, `/* @vite-ignore */`, `/* #__PURE__ */`, `/* @__PURE__ */`, `/* #__NO_SIDE_EFFECTS__ */`                                                                                   |
| JSX pragmas                               | `/** @jsx h */`, `/** @jsxImportSource preact */`, `/** @jsxRuntime classic */`, `/** @jsxFrag Fragment */`                                                                                               |
| Licences                                  | `/*! MIT */`, `/** @license MIT */`, `/** @preserve */`                                                                                                                                                   |
| Source maps                               | `//# sourceMappingURL=a.js.map`, `//@ sourceURL=a.js`                                                                                                                                                     |
| Editors                                   | `// #region`, `// #endregion`, `// noinspection JSUnusedGlobalSymbols`                                                                                                                                    |
| SonarQube, Semgrep, CSpell                | `// NOSONAR`, `// nosemgrep`, `// cspell:disable`                                                                                                                                                         |
| React Refresh                             | `// @refresh reset`                                                                                                                                                                                       |
| Jest, Vitest                              | `/** @jest-environment jsdom */`, `/** @vitest-environment jsdom */`                                                                                                                                      |

## Options

Every rule takes `commentTypes`: any of `"line"` (`//`), `"block"` (`/* */`) and `"jsdoc"` (`/** */`), defaulting to all three.

Every rule takes `allow`: regular expressions for comments to keep, such as ones that cite a ticket. A rule without `allow` uses the `allow` setting, and with neither, nothing is allowed. A rule's `allow` replaces the setting for that rule. See [Settings](#settings).

The declaration rules and `no-comments` take `ignores`: a list of traits. A comment on a declaration with any of them is ignored, and the rest are reported. Prefix a trait with `!` to match declarations without it: `"!implements"` is a class with no `implements` clause, and `"!static"` an instance member. Leave `ignores` out to report every declaration the rule covers.

The traits are TypeScript's and typescript-eslint's names:

| Traits                                                                         | Rules                                                                                                                                              |
| ------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `"exported"`                                                                   | every declaration rule and `no-comments`; for the member rules, whether the class, enum, interface or type alias the member belongs to is exported |
| `"implements"`                                                                 | `no-class-comments`, `no-class-member-comments`: the class has an `implements` clause                                                              |
| `"static"`                                                                     | `no-class-member-comments`                                                                                                                         |
| `"public"`, `"protected"`, `"private"`                                         | `no-class-member-comments`                                                                                                                         |
| `"const"`, `"let"`, `"var"`                                                    | `no-variable-comments`                                                                                                                             |
| `"interface"`, `"typeAlias"`                                                   | `no-type-comments`                                                                                                                                 |
| `"constructor"`, `"method"`, `"get"`, `"set"`, `"property"`                    | `no-class-member-comments`                                                                                                                         |
| `"property"`, `"method"`, `"get"`, `"set"`, `"call"`, `"construct"`, `"index"` | `no-type-member-comments`                                                                                                                          |

Unlike `!` in a config's `ignores` globs, which takes back an earlier pattern, `!` here negates one trait.

A kind always describes the declaration the comment is on. `no-enum-member-comments` takes only `exported`. `no-comments` takes every trait, and a kind matches wherever it appears: `"method"` is a class method and an interface method alike. File headers, trailing comments and comments on statements have no traits, so `ignores` never leaves them out.

Each kind of declaration has one rule, and members have their own: classes and class members, enums and enum members, types (interfaces and type aliases) and type members. To ban every comment on types, turn on both `no-type-comments` and `no-type-member-comments`.

Because a comment is ignored when its declaration has _any_ listed trait, `ignores` cannot ignore comments only where two traits meet: for example, only on the public members of exported classes. Split the files with `files`, or use `no-comments` with `contexts`, for that.

### Messages

The message is the feedback an agent or a person gets when a comment is reported: an agent reads it in its tool output and acts on it in its next edit, and a person sees it in their editor. Pointing it at your conventions, such as where docs belong in your codebase, makes the report say what to do there, not only what is wrong.

Every rule takes `message`, a custom message that replaces its own. Each rule's own message says what to do instead of the comment, and its page quotes it. On `no-comments`, a `contexts` entry can carry its own `message` too, which takes precedence for the comments that entry matches. See [Custom messages](#custom-messages).

## Settings

```js
{
  settings: {
    "agent-comments": {
      directives: ["generated by"],
      allow: ["^TODO\\([A-Z]+-\\d+\\)"],
    },
  },
}
```

Both take regular expressions, matched against a comment's text after any leading `*` and whitespace. A comment that matches either is never reported. A pattern that does not compile throws an error naming the setting or option it is in. They are for different comments:

|                                                                | `directives`                                    | `allow`                                                   |
| -------------------------------------------------------------- | ----------------------------------------------- | --------------------------------------------------------- |
| For                                                            | markers your tools read, such as `generated by` | your team's conventions, such as TODOs that cite a ticket |
| Where a pattern matches                                        | at the start of the text                        | anywhere in the text: start it with `^` for the start     |
| Compiled with the `u` flag                                     | no                                              | yes                                                       |
| Set on a rule                                                  | no: every rule keeps directives                 | yes: a rule's `allow` replaces the setting for that rule  |
| A matching `//` comment keeps the `//` lines directly below it | no                                              | yes, when they start in the same column                   |
| The comment below it gets no fix or suggestion                 | yes                                             | no                                                        |
| Built in                                                       | the [built-in list](#built-in-directives)       | nothing: with no `allow`, nothing is allowed              |

A tool may read a marker as applying to the next line, so the comment below a directive is never fixed: removing it could change what the marker covers. An `allow` pattern only keeps the comment it matches.

An `allow` pattern matches anywhere in a comment, so `"\\b[A-Z]+-\\d+\\b"` keeps any comment that mentions a ticket, and `"^[A-Z]+-\\d+:"` keeps only comments that start with one.

## Fixing existing comments

Fixing follows ESLint. `no-statement-comments`, `no-trailing-comments` and `no-comments` declare that they can fix, and ESLint applies their fixes when it runs with [`--fix`](https://eslint.org/docs/latest/use/command-line-interface#--fix). Without `--fix`, they only report. `no-comments` fixes only statement and trailing comments. Every rule also offers an editor suggestion that removes the comment it reports. `--fix` never applies suggestions.

`--fix` removes two kinds of comment:

- A comment that takes whole lines. Its lines go, and so does a blank line the removal would leave doubled or next to a bracket.
- A comment that ends a line after code. The comment goes, and so does the whitespace before it.

Other comments are only suggested, because removing them can change the code:

- A comment on a declaration or a file header. It may document something, so a person decides.
- A comment with code after it on the same line, such as `call(/* retries */ 3)`. Without the comment, the tokens on each side can run together: `return/* c */ x` would become `returnx`. The suggestion removes only the comment, and puts a space in its place when neither side has whitespace.
- A block comment that spans lines between code, such as `return /*\n */ x`. The line break in it ends the `return`. The suggestion puts the file's line break in its place.
- A JSX expression container that holds only the comment, such as `{/* note */}`. Removing it can join the text on each side. The suggestion removes the container, and its line when it stands alone. When the container sits next to text, or next to whitespace on the same line, there is no suggestion.
- A JSDoc comment (`/** */`), which can carry types such as `/** @type {Size} */` casts.
- A comment within the lines that a counted coverage directive, such as `/* c8 ignore next 3 */`, covers. Removing a line would move the lines it ignores.
- A comment that is the only content of a block, a function body, a class body, a `switch` body, a namespace block, or an object or array literal. ESLint's `no-empty` accepts an empty block that holds a comment, so removing the comment would raise an error.

Directives are never reported, so they are never removed. Some directives apply to the next line or node: `eslint-disable-next-line`, `oxlint-disable-next-line`, `@ts-expect-error`, `@ts-ignore`, `prettier-ignore`, `dprint-ignore`, `biome-ignore`, `deno-lint-ignore`, the coverage tools' `ignore next`, and every directive added with the `directives` setting. A comment below one of them, with only blank lines or other comments in between, gets no fix and no suggestion. In JSX, comment-only containers such as `{/* @ts-expect-error */}` count as comments. TypeScript looks back from an error past blank lines and `//` lines only, so removing a `//` comment there changes nothing for TypeScript. Removing a `/* */` or `{/* */}` line can make the directive start applying to code it did not cover before. The plugin applies one rule to every next-line directive and every kind of comment.

Other markers your tools read, if they are not [built in](#built-in-directives), go in the `directives` setting before you run `--fix`, and comments your team keeps by convention go in `allow`. If a project sets the `commentPattern` option of `no-fallthrough` or `default-case`, it must add that pattern to `settings["agent-comments"].directives`, because the plugin knows only the rules' default patterns. Each `directives` entry is matched at the start of a comment's text and is case-sensitive.

To keep comments when you run `--fix`:

- Preview the fixes with [`--fix-dry-run`](https://eslint.org/docs/latest/use/command-line-interface#--fix-dry-run).
- Limit fixes by rule type with [`--fix-type`](https://eslint.org/docs/latest/use/command-line-interface#--fix-type). The rules are of type `suggestion`, so `--fix-type problem,layout` leaves comments alone. It also stops every other rule's `suggestion` fixes, such as those of `prefer-const`, `eqeqeq` and `curly`.
- Run `--fix` with a separate config that turns these rules off, and lint with them on. The other rules keep fixing.

## Using it with eslint-plugin-jsdoc

The two plugins attach JSDoc to declarations the same way. If you use `jsdoc/require-jsdoc`, make sure it asks only for JSDoc your configuration allows: its default requires JSDoc on every function declaration, which `no-function-comments` bans for functions a module does not export. Turn off its fixer too, which inserts empty blocks. For the configuration above:

```js
"jsdoc/require-jsdoc": ["error", {
  require: { FunctionDeclaration: false },
  contexts: ["TSInterfaceDeclaration", "TSTypeAliasDeclaration", "TSPropertySignature", "TSMethodSignature"],
  enableFixer: false,
}],
```

`eslint --fix` removes statement and trailing comments. See [Fixing existing comments](#fixing-existing-comments).

The reasoning behind the rules is in [docs/design.md](docs/design.md).

## Performance

The rules need no type information. They classify each file's comments once and share the result, and their time grows in proportion to a file's nodes and comments. On TypeScript's `lib.dom`, `lib.es5` and `lib.webworker` declaration files, 65,000 lines with about 8,800 comments, `recommended` added about 250ms to about 1.8s of parsing, in December 2026.

In a large codebase:

- Ignore generated files, vendored code and `.d.ts` files. They tend to hold the most comments.
- Run ESLint with [`--cache`](https://eslint.org/docs/latest/use/command-line-interface#--cache), so it lints only the files that changed.
- Run ESLint with [`--concurrency auto`](https://eslint.org/docs/latest/use/command-line-interface#--concurrency), so it lints files on several threads.

```js
// eslint.config.js
import agentComments from "eslint-plugin-agent-comments";

export default [{ ignores: ["**/*.d.ts", "dist/", "vendor/"] }, agentComments.configs.recommended];
```

## How this differs

Compared with four other plugins that report comments, as their READMEs and published code describe them in December 2026:

|                     | eslint-plugin-agent-comments                                                                                               | [eslint-plugin-vibe-check](https://github.com/cahaseler/eslint-plugin-vibe-check) 1.4.3 | [eslint-plugin-ban-comments](https://www.npmjs.com/package/eslint-plugin-ban-comments) 1.0.3 | [eslint-plugin-no-comments](https://www.npmjs.com/package/eslint-plugin-no-comments) 1.2.1 | [eslint-plugin-no-comment-slop](https://www.npmjs.com/package/eslint-plugin-no-comment-slop) 0.6.1                                                           |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Matches comments by | What they are on: a declaration, the end of a line, a statement, the file header                                           | Words in the comment, such as "added" or "assume"                                       | Every comment, with exceptions by regular expression or prefix                               | Every comment, with exceptions by prefix. `eslint` and `global` are allowed by default     | How a comment is written, such as jargon, em dashes, banners and length, and comments at the end of a line                                                   |
| Ignores by trait    | `ignores`, such as `exported` or `!implements`                                                                             | Not in its README                                                                       | Not in its README                                                                            | Not in its README                                                                          | Not in its README                                                                                                                                            |
| JSDoc               | `commentTypes` on every rule, and `ignores` to keep comments on exported declarations                                      | Not in its README                                                                       | `allowJSDoc`                                                                                 | Not in its README, which links an issue about allowing it                                  | Asks for it: `prefer-jsdoc-for-exports` and `prefer-jsdoc-for-members` turn `//` into JSDoc, and `require-member-docs` asks for the rest of a type's members |
| Fix and suggestions | A suggestion on every rule, and `--fix` for statement and trailing comments                                                | `--fix` on one rule, `no-changelog-comments`                                            | `--fix` removes disallowed comments                                                          | `--fix` removes every reported comment                                                     | `--fix` on five rules, which never rewrites wording, and a suggestion on `no-jargon`                                                                         |
| Flat config         | Yes, with `recommended` and `strict`                                                                                       | Yes, with `recommended` and `strict`                                                    | Not in its README, which shows `.eslintrc`                                                   | Yes, with no presets                                                                       | Yes, with `recommended`. The same rules run in oxlint and rslint                                                                                             |
| Coding agent hooks  | [`eslint-agents-hook`][hook], which sends any ESLint error back to Claude Code, Codex and Gemini CLI                       | Not in its README                                                                       | Not in its README                                                                            | Not in its README                                                                          | Not in its README                                                                                                                                            |
| Existing violations | [`eslint-suppression-burndown`][burndown], which shows ESLint's bulk suppressions going down over time, by rule or by file | Not in its README                                                                       | Not in its README                                                                            | Not in its README                                                                          | Not in its README. Its CLI lints only the comments a branch changed                                                                                          |

[hook]: https://github.com/mathewtrivett/eslint-agents/tree/main/packages/eslint-agents-hook
[burndown]: https://github.com/mathewtrivett/eslint-agents/tree/main/packages/eslint-suppression-burndown

## Licence

[MIT](LICENSE)
