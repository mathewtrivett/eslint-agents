# agent-comments/no-statement-comments

📝 Disallow a comment inside a body or on a plain statement.

💼 This rule is enabled in the ✅ `recommended` config.

<!-- end auto-generated rule header -->

Reports the comments no other place rule covers: narration inside function bodies, divider lines between statements, comments inside an interface body, `//` comments above declarations, and JSDoc on anything that is not a contract or an exported declaration.

## Rule details

Examples of **incorrect** code:

```ts
function total(items: Item[]) {
  // add up the prices
  return items.reduce((sum, item) => sum + item.price, 0);
}
```

```ts
// ---- helpers ----
const round = (value: number) => Math.round(value);
```

```ts
export interface Item {
  // price in cents
  price: number;
}
```

Examples of **correct** code:

```ts
export interface Item {
  /** The price in cents. */
  price: number;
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

## Settings

Which JSDoc counts as documenting a contract is set by `settings["agent-comments"].contracts`; see the [README](../../README.md#settings).
