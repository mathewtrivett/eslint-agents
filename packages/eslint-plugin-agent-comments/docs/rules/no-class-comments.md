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

### `exclude`

Allow comments on classes with any of these traits, and report the rest. Leave it out to report every class.

- `"exported"` or `"notExported"`: whether the module exports the class. A class expression takes this from the variable it is assigned to; anywhere else it counts as not exported. It counts as exported when declared with `export` or `export default`, or exported later with `export { name }`, `export default name` or `export =`.
- `"withInterface"` or `"withoutInterface"`: whether the class has an `implements` clause.

```js
"agent-comments/no-class-comments": ["error", { exclude: ["withoutInterface"] }]
```

With that option the rule reports comments on classes that implement an interface, which documents them, and allows them on the rest.
