# agent-comments/no-class-member-comments

📝 Disallow comments on class members.

<!-- end auto-generated rule header -->

Reports comments on class members: the constructor, methods, getters, setters, properties and accessor properties, abstract ones included.

A comment is on a declaration when it sits directly above it (or above its decorators or `export`), on its own line, with no blank line in between. Several comments stacked that way are all on it. This is how `eslint-plugin-jsdoc` attaches JSDoc, applied to every comment type.

## Rule details

Examples of **incorrect** code:

```ts
export class PostgresStore implements Store {
  /** Reads a row by id. */
  read(id: string) {}
}
```

Examples of **correct** code:

```ts
export class PostgresStore implements Store {
  read(id: string) {}
}
```

## Options

### `commentTypes`

The comment types to report: any of `"line"` (`//`), `"block"` (`/* */`) and `"jsdoc"` (`/** */`). Defaults to all three.

### `exported`

`true` reports only members of classes the module exports; `false` only members of classes it does not. Exported means declared with `export` or `export default`, or exported later with `export { name }`, `export default name` or `export =`. Leave it out to report both.

A member of a class expression belongs to the variable the class is assigned to; a class expression anywhere else counts as not exported.

### `implements`

`true` reports only members of classes with an `implements` clause; `false` only members of classes without one.

### `accessibility`

Only members with one of these accessibilities: any of `"public"`, `"protected"` and `"private"`. A member with no modifier is `public`, and a `#private` member is `private`.

### `static`

`true` reports only `static` members; `false` only instance members.

### `kind`

Only members of these kinds: any of `"constructor"`, `"method"`, `"get"`, `"set"` and `"property"`. Accessor properties (`accessor x`) are `"property"`.

```js
"agent-comments/no-class-member-comments": ["error", {
  implements: true,
  accessibility: ["public"],
  static: false,
  kind: ["method", "get", "set", "property"],
}]
```

With those options the rule reports comments on the members that implement the class's interface, and allows them on the constructor, static members and members only the class uses.
