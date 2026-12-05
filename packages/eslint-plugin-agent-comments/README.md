# eslint-plugin-agent-comments

ESLint rules that ban comments by what they are on: file headers, trailing comments, narration inside function bodies, and comments on each kind of declaration, from functions and variables to class members, enums and type members. Agents, and people, write these comments readily, and they repeat the code or go stale.

Each rule covers one target, and its `ignores` option leaves out declarations by trait, such as the ones a module exports, or classes that do not implement an interface. You choose the rules for each set of files with ESLint's usual `files`, `ignores` and severities. To require JSDoc, or check what it says, use [`eslint-plugin-jsdoc`](https://github.com/gajus/eslint-plugin-jsdoc) alongside it.

## Why this exists

Agents love writing code. They also love writing comments.

> Comments are a liability.
>
> — [Lauren Tan](https://www.youtube.com/watch?v=O_zcc6Xl12g&t=419s)

- Comments count towards token usage.
- Comments can go stale.
- Sometimes agents will read the comments and skip the code.

## Install

```sh
npm install --save-dev eslint eslint-plugin-agent-comments
```

Requires ESLint 9 or 10 with flat config, and Node `^22.13.0 || >=24`.

## Usage

There is no preset yet: a `recommended` set will come from how projects use the rules. This configuration allows JSDoc only on the contract a module offers (its exports, its interfaces and types, and the classes and members that are not already documented by an interface) and bans every comment in tests:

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

| Name                                                               | Description                                                                                |
| :----------------------------------------------------------------- | :----------------------------------------------------------------------------------------- |
| [no-class-comments](docs/rules/no-class-comments.md)               | Disallow comments on classes                                                               |
| [no-class-member-comments](docs/rules/no-class-member-comments.md) | Disallow comments on class members                                                         |
| [no-comments](docs/rules/no-comments.md)                           | Disallow every comment, or the comments on and in the nodes that `contexts` selects        |
| [no-enum-comments](docs/rules/no-enum-comments.md)                 | Disallow comments on enums                                                                 |
| [no-enum-member-comments](docs/rules/no-enum-member-comments.md)   | Disallow comments on enum members                                                          |
| [no-file-header-comments](docs/rules/no-file-header-comments.md)   | Disallow a comment before the file's first statement that is not attached to a declaration |
| [no-function-comments](docs/rules/no-function-comments.md)         | Disallow comments on functions                                                             |
| [no-namespace-comments](docs/rules/no-namespace-comments.md)       | Disallow comments on namespaces and module declarations                                    |
| [no-statement-comments](docs/rules/no-statement-comments.md)       | Disallow a comment inside a body or on code that is not a declaration                      |
| [no-trailing-comments](docs/rules/no-trailing-comments.md)         | Disallow a comment on the same line as code                                                |
| [no-type-comments](docs/rules/no-type-comments.md)                 | Disallow comments on interfaces and type aliases                                           |
| [no-type-member-comments](docs/rules/no-type-member-comments.md)   | Disallow comments on members of interfaces and type literals                               |
| [no-variable-comments](docs/rules/no-variable-comments.md)         | Disallow comments on module-level variables                                                |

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
2. Otherwise, a comment that shares a line with code is trailing.
3. Otherwise, a comment before the file's first statement is a file header.
4. Anything else is a statement comment.

`no-comments` is the exception: it reports by selector, so it can overlap the other rules.

Directives are never reported: ESLint, TypeScript, Prettier, Biome, oxlint and Deno comments, coverage pragmas, bundler annotations, JSX pragmas, triple-slash references, licence comments (`/*!`, `@license`, `@preserve`) and shebangs.

## Options

Every rule takes `commentTypes`: any of `"line"` (`//`), `"block"` (`/* */`) and `"jsdoc"` (`/** */`), defaulting to all three.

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
    "agent-comments": { directives: ["generated by"] },
  },
}
```

`directives` adds regular expressions for further comments that tools read. Each is matched against the start of a comment's text, after any leading `*` and whitespace.

## Using it with eslint-plugin-jsdoc

The two plugins attach JSDoc to declarations the same way. If you use `jsdoc/require-jsdoc`, make sure it asks only for JSDoc your configuration allows: its default requires JSDoc on every function declaration, which `no-function-comments` bans for functions a module does not export. Turn off its fixer too, which inserts empty blocks. For the configuration above:

```js
"jsdoc/require-jsdoc": ["error", {
  require: { FunctionDeclaration: false },
  contexts: ["TSInterfaceDeclaration", "TSTypeAliasDeclaration", "TSPropertySignature", "TSMethodSignature"],
  enableFixer: false,
}],
```

The rules report only: deleting a comment loses what it says, so none of them fix.

The reasoning behind the rules is in [docs/design.md](docs/design.md).

## How this differs

Compared with four other plugins that report comments, as their READMEs and published code describe them in December 2026:

|                     | eslint-plugin-agent-comments                                                                             | [eslint-plugin-vibe-check](https://github.com/cahaseler/eslint-plugin-vibe-check) 1.4.3 | [eslint-plugin-ban-comments](https://www.npmjs.com/package/eslint-plugin-ban-comments) 1.0.3 | [eslint-plugin-no-comments](https://www.npmjs.com/package/eslint-plugin-no-comments) 1.2.1 | [eslint-plugin-no-comment-slop](https://www.npmjs.com/package/eslint-plugin-no-comment-slop) 0.6.1                                                           |
| ------------------- | -------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Matches comments by | What they are on: a declaration, the end of a line, a statement, the file header                         | Words in the comment, such as "added" or "assume"                                       | Every comment, with exceptions by regular expression or prefix                               | Every comment, with exceptions by prefix. `eslint` and `global` are allowed by default     | How a comment is written, such as jargon, em dashes, banners and length, and comments at the end of a line                                                   |
| Ignores by trait    | `ignores`, such as `exported` or `!implements`                                                           | Not in its README                                                                       | Not in its README                                                                            | Not in its README                                                                          | Not in its README                                                                                                                                            |
| JSDoc               | `commentTypes` on every rule, and `ignores` to keep comments on exported declarations                    | Not in its README                                                                       | `allowJSDoc`                                                                                 | Not in its README, which links an issue about allowing it                                  | Asks for it: `prefer-jsdoc-for-exports` and `prefer-jsdoc-for-members` turn `//` into JSDoc, and `require-member-docs` asks for the rest of a type's members |
| Fix and suggestions | A suggestion on every rule, and `--fix` for statement and trailing comments                              | `--fix` on one rule, `no-changelog-comments`                                            | `--fix` removes disallowed comments                                                          | `--fix` removes every reported comment                                                     | `--fix` on five rules, which never rewrites wording, and a suggestion on `no-jargon`                                                                         |
| Flat config         | Yes, with `recommended` and `strict`                                                                     | Yes, with `recommended` and `strict`                                                    | Not in its README, which shows `.eslintrc`                                                   | Yes, with no presets                                                                       | Yes, with `recommended`. The same rules run in oxlint and rslint                                                                                             |
| Coding agent hooks  | [`eslint-agents-hook`][hook], which sends any ESLint error back to Claude Code and Gemini CLI            | Not in its README                                                                       | Not in its README                                                                            | Not in its README                                                                          | Not in its README                                                                                                                                            |
| Suppressions in CI  | The [`eslint-suppression-burndown`][burndown] action, for any rules, built on ESLint's bulk suppressions | Not in its README                                                                       | Not in its README                                                                            | Not in its README                                                                          | Not in its README. Its CLI lints only the comments a branch changed                                                                                          |

[hook]: https://github.com/mathewtrivett/eslint-agents/tree/main/packages/eslint-agents-hook
[burndown]: https://github.com/mathewtrivett/eslint-agents/tree/main/eslint-suppression-burndown

## Licence

[MIT](LICENSE)
