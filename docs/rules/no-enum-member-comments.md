# agent-comments/no-enum-member-comments

📝 Disallow comments on enum members.

<!-- end auto-generated rule header -->

Reports comments on enum members.

A comment is on a declaration when it sits directly above it (or above its decorators or `export`), on its own line, with no blank line in between. Several comments stacked that way are all on it. This is how `eslint-plugin-jsdoc` attaches JSDoc, applied to every comment type.

## Rule details

Examples of **incorrect** code:

```ts
enum Color {
  /** The brand red. */
  Red,
}
```

Examples of **correct** code:

```ts
enum Color {
  BrandRed,
}
```

## Options

### `commentTypes`

The comment types to report: any of `"line"` (`//`), `"block"` (`/* */`) and `"jsdoc"` (`/** */`). Defaults to all three.

### `exported`

`true` reports only members of enums the module exports; `false` only members of enums it does not. Exported means declared with `export` or `export default`, or exported later with `export { name }`, `export default name` or `export =`. Leave it out to report both.

```js
"agent-comments/no-enum-member-comments": ["error", { exported: false }]
```
