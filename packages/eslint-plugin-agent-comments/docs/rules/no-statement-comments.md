# agent-comments/no-statement-comments

📝 Disallow a comment inside a body or on code that is not a declaration.

🔧💡 This rule is automatically fixable by the [`--fix` CLI option](https://eslint.org/docs/latest/user-guide/command-line-interface#--fix) and manually fixable by [editor suggestions](https://eslint.org/docs/latest/use/core-concepts#rule-suggestions).

<!-- end auto-generated rule header -->

Reports the comments that are not on a declaration, not a file header and not trailing: narration inside function bodies, divider lines between statements, and comments on variables declared inside functions.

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

## Options

### `commentTypes`

The comment types to report: any of `"line"` (`//`), `"block"` (`/* */`) and `"jsdoc"` (`/** */`). Defaults to all three.

```js
"agent-comments/no-statement-comments": ["error", { commentTypes: ["line", "block"] }]
```

### `fix`

Remove the reported comments when ESLint runs with `--fix`. JSDoc comments are never fixed. Defaults to `false`, because removing a comment loses what it says. Removal is also offered as an editor suggestion, whatever `fix` is set to.

```js
"agent-comments/no-statement-comments": ["error", { fix: true }]
```

### `message`

Agents read the message in their tool output and people in their editor, so use it to say what your codebase does instead, such as where the docs belong.

The message to report in place of the rule's own, which is:

> Remove this comment. Make the code say it with clearer names, or move the reason to the declaration it belongs to.

```js
"agent-comments/no-statement-comments": ["error", { message: "Extract a well-named function instead of narrating." }]
```
