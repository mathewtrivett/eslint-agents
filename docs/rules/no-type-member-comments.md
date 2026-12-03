# agent-comments/no-type-member-comments

📝 Disallow comments on members of interfaces and type literals.

<!-- end auto-generated rule header -->

Reports comments on the members of interfaces and object type literals: properties, methods, call and construct signatures, and index signatures.

A comment is on a declaration when it sits directly above it (or above its decorators or `export`), on its own line, with no blank line in between. Several comments stacked that way are all on it. This is how `eslint-plugin-jsdoc` attaches JSDoc, applied to every comment type.

## Rule details

Examples of **incorrect** code:

```ts
export interface Row {
  /** The row's id. */
  id: string;
}
```

Examples of **correct** code:

```ts
export interface Row {
  id: string;
}
```

## Options

### `commentTypes`

The comment types to report: any of `"line"` (`//`), `"block"` (`/* */`) and `"jsdoc"` (`/** */`). Defaults to all three.

```js
"agent-comments/no-type-member-comments": ["error", { commentTypes: ["line", "block"] }]
```

## When not to use it

When interfaces are the contract callers rely on and their members carry the documentation, as in projects that require JSDoc on them with `jsdoc/require-jsdoc`.
