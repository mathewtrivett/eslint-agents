# agent-comments/no-trailing-comments

📝 Disallow a comment on the same line as code.

💼 This rule is enabled in the ✅ `recommended` config.

🔧💡 This rule is automatically fixable by the [`--fix` CLI option](https://eslint.org/docs/latest/user-guide/command-line-interface#--fix) and manually fixable by [editor suggestions](https://eslint.org/docs/latest/use/core-concepts#rule-suggestions).

<!-- end auto-generated rule header -->

A comment on the same line as code usually explains a value or a step that a clearer name would explain instead.

This does the job of ESLint's core `no-inline-comments`, but skips this plugin's directives, so pragmas such as `/* @__PURE__ */` and `// eslint-disable-line` pass. Turn `no-inline-comments` off when you use it.

## Rule details

Examples of **incorrect** code:

```ts
const timeout = 30; // seconds
```

```ts
retry(/* attempts */ 3);
```

Examples of **correct** code:

```ts
const timeoutSeconds = 30;
```

```ts
const value = /* @__PURE__ */ create();
```

## Fixing

`--fix` removes the reported comments that end a line after code. Comments with code after them, block comments that span lines between code, JSX comment containers and JSDoc comments are only suggested. A comment below a next-line directive, such as `eslint-disable-next-line` or `@ts-expect-error`, with only blank lines or comments in between, gets no fix and no suggestion. Comments within the lines an `ignore next N` coverage directive covers, and a comment that is the only content of a block or literal, are only suggested. [Fixing existing comments](../../README.md#fixing-existing-comments) has the details.

## Options

### `allow`

Regular expressions for comments to keep, such as ones that cite a ticket. Each is searched for anywhere in a comment's text, after any leading `*` and whitespace, so start one with `^` to match only at the start. A `//` comment that matches also keeps the `//` lines directly below it that start in the same column, so an explanation over several lines is kept whole. Without it, the rule uses the [`allow` setting](../../README.md#settings), and with neither, nothing is allowed. Set here, `allow` replaces the setting for this rule, so `[]` stops this rule using it.

```js
"agent-comments/no-trailing-comments": ["error", { allow: ["^TODO\\([A-Z]+-\\d+\\)"] }]
```

### `commentTypes`

The comment types to report: any of `"line"` (`//`), `"block"` (`/* */`) and `"jsdoc"` (`/** */`). Defaults to all three.

```js
"agent-comments/no-trailing-comments": ["error", { commentTypes: ["line"] }]
```

### `message`

Agents read the message in their tool output and people in their editor, so use it to say what your codebase does instead, such as where the docs belong.

The message to report in place of the rule's own, which is:

> Remove this comment, or make the code on this line say it with a clearer name or a named constant.

```js
"agent-comments/no-trailing-comments": ["error", { message: "Name the unit in the variable instead." }]
```
