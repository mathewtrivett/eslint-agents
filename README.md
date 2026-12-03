# eslint-plugin-agent-comments

ESLint rules that ban comments by what they are on: file headers, trailing comments, narration inside function bodies, and comments on each kind of declaration, from functions and variables to class members, enums and type members. Agents, and people, write these comments readily, and they repeat the code or go stale.

Each rule covers one target, and its options narrow it further, such as to declarations a module does not export, or to classes that implement an interface. You choose the rules for each set of files with ESLint's usual `files`, `ignores` and severities. To require JSDoc, or check what it says, use [`eslint-plugin-jsdoc`](https://github.com/gajus/eslint-plugin-jsdoc) alongside it.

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
      "agent-comments/no-function-comments": ["error", { exported: false }],
      "agent-comments/no-variable-comments": ["error", { exported: false }],
      "agent-comments/no-class-comments": ["error", { implements: true }],
      "agent-comments/no-class-member-comments": [
        "error",
        { implements: true, accessibility: ["public"], static: false },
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

The declaration rules take filters that narrow what they report. A filter you leave out matches everything, and filters combine: a comment is reported only when every filter matches.

| Filter          | Values                                                                         | Rules                                                                                                                            |
| --------------- | ------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------- |
| `exported`      | `true` or `false`                                                              | every declaration rule; for the member rules, whether the class, enum, interface or type alias the member belongs to is exported |
| `implements`    | `true` or `false`                                                              | `no-class-comments`, `no-class-member-comments`                                                                                  |
| `accessibility` | `"public"`, `"protected"`, `"private"`                                         | `no-class-member-comments`                                                                                                       |
| `static`        | `true` or `false`                                                              | `no-class-member-comments`                                                                                                       |
| `kind`          | `"const"`, `"let"`, `"var"`                                                    | `no-variable-comments`                                                                                                           |
| `kind`          | `"interface"`, `"typeAlias"`                                                   | `no-type-comments`                                                                                                               |
| `kind`          | `"constructor"`, `"method"`, `"get"`, `"set"`, `"property"`                    | `no-class-member-comments`                                                                                                       |
| `kind`          | `"property"`, `"method"`, `"get"`, `"set"`, `"call"`, `"construct"`, `"index"` | `no-type-member-comments`                                                                                                        |

`kind` always describes the declaration the comment is on. `no-enum-member-comments` takes only `exported`.

Each kind of declaration has one rule, and members have their own: classes and class members, enums and enum members, types (interfaces and type aliases) and type members. To ban every comment on types, turn on both `no-type-comments` and `no-type-member-comments`.

Because a rule is configured once per file, filters cannot express "either": for example, classes that are not exported _or_ that implement an interface. Use `no-comments` with `contexts` for that.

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

## Licence

[MIT](LICENSE)
