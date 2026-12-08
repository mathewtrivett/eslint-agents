# agent-comments/no-comments

📝 Disallow every comment, or the comments on and in the nodes that `contexts` selects.

💼 This rule is enabled in the 🔒 `strict` config.

🔧💡 This rule is automatically fixable by the [`--fix` CLI option](https://eslint.org/docs/latest/user-guide/command-line-interface#--fix) and manually fixable by [editor suggestions](https://eslint.org/docs/latest/use/core-concepts#rule-suggestions).

<!-- end auto-generated rule header -->

With no options, reports every comment in the file, for files that should have none, such as tests, fixtures, stories and generated code. With `contexts`, reports only the comments on and in the nodes the selectors match. Directives always pass.

## Rule details

Examples of **incorrect** code, with `"agent-comments/no-comments": "error"`:

```ts
// checks the total
it("adds the prices", () => {
  expect(total(items)).toBe(300);
});
```

Examples of **correct** code:

```ts
it("adds the prices", () => {
  // @ts-expect-error the fixture is partial
  expect(total(items)).toBe(300);
});
```

## Fixing

`--fix` removes reported statement and trailing comments that take whole lines or end a line after code. Comments on declarations and file headers are only suggested. Comments with code after them, block comments that span lines between code, JSX comment containers and JSDoc comments are only suggested. A comment below a next-line directive, such as `eslint-disable-next-line` or `@ts-expect-error`, with only blank lines or comments in between, gets no fix and no suggestion. Comments within the lines an `ignore next N` coverage directive covers, and a comment that is the only content of a block or literal, are only suggested. [Fixing existing comments](../../README.md#fixing-existing-comments) has the details.

## Options

### `contexts`

[ESLint selectors](https://eslint.org/docs/latest/extend/selectors) for the nodes whose comments to report, as in `eslint-plugin-jsdoc`. Each entry is a selector string, or an object with `context` and an optional `message`. A comment is on a node when it sits inside it, or is attached to it as comments attach to declarations: it starts its own line directly above the node, or above its decorators or the `export` around it, with no blank line in between. When a comment matches several entries, the first entry's message is used.

```js
"agent-comments/no-comments": ["error", {
  contexts: [
    "TSTypeAliasDeclaration",
    { context: "CallExpression[callee.name='it']", message: "Name the test so it needs no comment." },
  ],
}]
```

### `ignores`

Ignore comments on declarations with any of these traits: any trait the declaration rules take, such as `"exported"`, `"implements"`, `"static"`, `"private"` or a kind like `"interface"`. Prefix a trait with `!` to match declarations without it. A member takes `exported` and `implements` from the class, enum, interface or type alias it belongs to. File headers, trailing comments and comments on statements have no traits, so they are always reported. See the [traits table](../../README.md#options) for what each means.

```js
"agent-comments/no-comments": ["error", { ignores: ["exported"] }]
```

With that option the rule bans every comment except those on exported declarations and their members. A kind matches wherever it appears: `"method"` is a class method and an interface method alike. To treat each kind of declaration differently, use the declaration rules.

With `contexts`, `ignores` applies to the comments the selectors match.

### `allow`

Regular expressions for comments to keep, such as ones that cite a ticket. Each is searched for anywhere in a comment's text, after any leading `*` and whitespace, so start one with `^` to match only at the start. A `//` comment that matches also keeps the `//` lines directly below it that start in the same column, so an explanation over several lines is kept whole. Without it, the rule uses the [`allow` setting](../../README.md#settings), and with neither, nothing is allowed. Set here, `allow` replaces the setting for this rule, so `[]` stops this rule using it.

```js
"agent-comments/no-comments": ["error", { allow: ["^TODO\\([A-Z]+-\\d+\\)"] }]
```

### `commentTypes`

The comment types to report: any of `"line"` (`//`), `"block"` (`/* */`) and `"jsdoc"` (`/** */`). Defaults to all three.

```js
"agent-comments/no-comments": ["error", { commentTypes: ["jsdoc"] }]
```

### `message`

Agents read the message in their tool output and people in their editor, so use it to say what your codebase does instead, such as where the docs belong.

The message to report in place of the rule's own, which is:

> Remove this comment. If the intent is unclear, rename the identifier or extract a function.

A `contexts` entry's own `message` takes precedence for the comments that entry matches, so `message` is the fallback for the rest.

```js
"agent-comments/no-comments": ["error", {
  contexts: [{ context: "CallExpression[callee.name=/^(it|test)$/]", message: "Put what the test checks in its name." }, "Program"],
  message: "Tests need no comments.",
}]
```
