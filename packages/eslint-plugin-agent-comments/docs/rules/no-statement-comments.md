# agent-comments/no-statement-comments

📝 Disallow a comment inside a body or on code that is not a declaration.

💼 This rule is enabled in the ✅ `recommended` config.

🔧💡 This rule is automatically fixable by the [`--fix` CLI option](https://eslint.org/docs/latest/user-guide/command-line-interface#--fix) and manually fixable by [editor suggestions](https://eslint.org/docs/latest/use/core-concepts#rule-suggestions).

<!-- end auto-generated rule header -->

Reports the comments that are not on a declaration, not a file header and not trailing: narration inside function bodies, divider lines between statements, comments on variables declared inside functions, and JSX comments on their own line, such as `{/* header */}`.

## Rule details

Examples of **incorrect** code:

```ts
function total(items: Item[]) {
  // add up the prices
  return items.reduce((sum, item) => sum + item.price, 0);
}
```

```ts
const rate = 0.2;

// ---- helpers ----

const round = (value: number) => Math.round(value);
```

Examples of **correct** code:

```ts
function total(items: Item[]) {
  return items.reduce((sum, item) => sum + item.price, 0);
}
```

```ts
function total(items: Item[]) {
  // eslint-disable-next-line no-restricted-syntax
  return items.reduce((sum, item) => sum + item.price, 0);
}
```

## Fixing

`--fix` removes the reported comments that take whole lines. Comments with code after them, block comments that span lines between code, JSX comment containers and JSDoc comments are only suggested. A comment below a next-line directive, such as `eslint-disable-next-line` or `@ts-expect-error`, with only blank lines or comments in between, gets no fix and no suggestion. Comments within the lines an `ignore next N` coverage directive covers, and a comment that is the only content of a block or literal, are only suggested. [Fixing existing comments](../../README.md#fixing-existing-comments) has the details.

## Options

### `allow`

Regular expressions for comments to keep, such as ones that cite a ticket. Each is searched for anywhere in a comment's text, after any leading `*` and whitespace, so start one with `^` to match only at the start. A `//` comment that matches also keeps the `//` lines directly below it that start in the same column, so an explanation over several lines is kept whole. Without it, the rule uses the [`allow` setting](../../README.md#settings), and with neither, nothing is allowed. Set here, `allow` replaces the setting for this rule, so `[]` stops this rule using it.

```js
"agent-comments/no-statement-comments": ["error", { allow: ["^TODO\\([A-Z]+-\\d+\\)"] }]
```

### `commentTypes`

The comment types to report: any of `"line"` (`//`), `"block"` (`/* */`) and `"jsdoc"` (`/** */`). Defaults to all three.

```js
"agent-comments/no-statement-comments": ["error", { commentTypes: ["line", "block"] }]
```

### `message`

Agents read the message in their tool output and people in their editor, so use it to say what your codebase does instead, such as where the docs belong.

The message to report in place of the rule's own, which is:

> Remove this comment. Make the code say it with clearer names, or move the reason to the declaration it belongs to.

```js
"agent-comments/no-statement-comments": ["error", { message: "Extract a well-named function instead of narrating." }]
```
