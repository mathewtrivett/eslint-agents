# agent-comments/no-function-comments

📝 Disallow comments on functions.

<!-- end auto-generated rule header -->

Reports comments on functions: function declarations at any depth, `declare function` and overload signatures, and variables whose value is a function or arrow function.

A comment is on a declaration when it sits directly above it (or above its decorators or `export`), on its own line, with no blank line in between. Several comments stacked that way are all on it. This is how `eslint-plugin-jsdoc` attaches JSDoc, applied to every comment type.

## Rule details

Examples of **incorrect** code:

```ts
/** Rounds to two decimal places. */
function round(value: number) {}
```

```ts
// Formats an amount.
export const format = (amount: number) => `${amount}`;
```

Examples of **correct** code:

```ts
function roundToCents(value: number) {}
```

## Options

### `commentTypes`

The comment types to report: any of `"line"` (`//`), `"block"` (`/* */`) and `"jsdoc"` (`/** */`). Defaults to all three.

### `exclude`

Allow comments on functions with any of these traits, and report the rest. Leave it out to report every function.

- `"exported"` or `"notExported"`: whether the module exports the function. It counts as exported when declared with `export` or `export default`, or exported later with `export { name }`, `export default name` or `export =`.

```js
"agent-comments/no-function-comments": ["error", { exclude: ["exported"] }]
```
