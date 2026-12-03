# agent-comments/no-type-comments

📝 Disallow comments on interfaces and type aliases.

<!-- end auto-generated rule header -->

Reports comments on types: interfaces and type aliases, including `declare` ones. Comments on their members are covered by `no-type-member-comments`.

A comment is on a declaration when it sits directly above it (or above its decorators or `export`), on its own line, with no blank line in between. Several comments stacked that way are all on it. This is how `eslint-plugin-jsdoc` attaches JSDoc, applied to every comment type.

## Rule details

Examples of **incorrect** code:

```ts
/** A stored row. */
export interface Row {
  id: string;
}
```

```ts
// An amount in cents.
export type Amount = number;
```

Examples of **correct** code:

```ts
export interface Row {
  id: string;
}
```

```ts
export type AmountInCents = number;
```

## Options

### `commentTypes`

The comment types to report: any of `"line"` (`//`), `"block"` (`/* */`) and `"jsdoc"` (`/** */`). Defaults to all three.

### `exported`

`true` reports only declarations the module exports; `false` only those it does not. A declaration counts as exported when it is declared with `export` or `export default`, or exported later with `export { name }`, `export default name` or `export =`. Leave it out to report both.

### `kind`

Only types of these kinds: any of `"interface"` and `"typeAlias"`, the names typescript-eslint's `naming-convention` uses. Leave it out to report both.

```js
"agent-comments/no-type-comments": ["error", { exported: false }]
```
