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

### `exclude`

Allow comments on members with any of these traits, and report the rest. Leave it out to report every member.

- `"exported"` or `"notExported"`: whether the module exports the class the member belongs to. A member of a class expression takes this from the variable the class is assigned to; anywhere else it counts as not exported. It counts as exported when declared with `export` or `export default`, or exported later with `export { name }`, `export default name` or `export =`.
- `"withInterface"` or `"withoutInterface"`: whether the class the member belongs to has an `implements` clause.
- `"static"` or `"instance"`: whether the member is `static`.
- `"public"`, `"protected"` or `"private"`: the member's accessibility. A member with no modifier is `public`, and a `#private` member is `private`.
- The kind of member: `"constructor"`, `"method"`, `"get"`, `"set"` or `"property"`. Accessor properties (`accessor x`) are `"property"`.

```js
"agent-comments/no-class-member-comments": ["error", {
  exclude: ["withoutInterface", "protected", "private", "static", "constructor"],
}]
```

With those options the rule reports comments on the members that implement the class's interface, and allows them on the constructor, static members, members only the class uses, and members of classes with no interface.
