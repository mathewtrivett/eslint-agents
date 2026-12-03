# agent-comments/no-implementation-comments

📝 Disallow JSDoc on a class that implements an interface, or on its public members.

💼 This rule is enabled in the ✅ `recommended` config.

<!-- end auto-generated rule header -->

When a class `implements` an interface, the interface documents the contract. JSDoc on the class, or on the members that implement the interface, repeats it and drifts from it. Reports JSDoc on:

- a class with an `implements` clause
- its public members: methods, properties and accessors that are not `private`, `protected`, `#private` or `static`, and are not the constructor

## Rule details

Examples of **incorrect** code:

```ts
/** Stores rows in Postgres. */
export class PostgresStore implements Store {
  /** Reads a row by id. */
  read(id: string) {}
}
```

Examples of **correct** code:

```ts
export class PostgresStore implements Store {
  read(id: string) {}

  /** Opens a pooled connection, retrying once on timeout. */
  private connect() {}
}
```

## Options

### `commentTypes`

The comment types to report: any of `"line"` (`//`), `"block"` (`/* */`) and `"jsdoc"` (`/** */`). Defaults to all three.

```js
"agent-comments/no-implementation-comments": ["error", { commentTypes: ["line", "block"] }]
```

## When not to use it

In JavaScript files, which have no `implements` clause, the rule reports nothing.
