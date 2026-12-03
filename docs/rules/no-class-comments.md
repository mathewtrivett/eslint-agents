# agent-comments/no-class-comments

📝 Disallow comments on classes.

<!-- end auto-generated rule header -->

Reports comments on classes: class declarations, `export default class`, class expressions assigned to a variable, and class expressions elsewhere.

A comment is on a declaration when it sits directly above it (or above its decorators or `export`), on its own line, with no blank line in between. Several comments stacked that way are all on it. This is how `eslint-plugin-jsdoc` attaches JSDoc, applied to every comment type.

## Rule details

Examples of **incorrect** code:

```ts
/** Stores rows in Postgres. */
export class PostgresStore implements Store {}
```

```ts
// A cache.
const Cache = class {};
```

Examples of **correct** code:

```ts
export class PostgresStore implements Store {}
```

## Options

### `commentTypes`

The comment types to report: any of `"line"` (`//`), `"block"` (`/* */`) and `"jsdoc"` (`/** */`). Defaults to all three.

### `exported`

`true` reports only declarations the module exports; `false` only those it does not. A declaration counts as exported when it is declared with `export` or `export default`, or exported later with `export { name }`, `export default name` or `export =`. Leave it out to report both.

### `implements`

`true` reports only classes with an `implements` clause, whose interface documents them; `false` only classes without one. Leave it out to report both.

```js
"agent-comments/no-class-comments": ["error", { implements: true }]
```
