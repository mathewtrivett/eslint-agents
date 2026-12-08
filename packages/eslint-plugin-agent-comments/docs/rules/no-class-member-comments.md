# agent-comments/no-class-member-comments

📝 Disallow comments on class members.

💼 This rule is enabled in the ✅ `recommended` config.

💡 This rule is manually fixable by [editor suggestions](https://eslint.org/docs/latest/use/core-concepts#rule-suggestions).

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

### `allow`

Regular expressions for comments to keep, such as ones that cite a ticket. Each is searched for anywhere in a comment's text, after any leading `*` and whitespace, so start one with `^` to match only at the start. A `//` comment that matches also keeps the `//` lines directly below it that start in the same column, so an explanation over several lines is kept whole. Without it, the rule uses the [`allow` setting](../../README.md#settings), and with neither, nothing is allowed. Set here, `allow` replaces the setting for this rule, so `[]` stops this rule using it.

```js
"agent-comments/no-class-member-comments": ["error", { allow: ["^TODO\\([A-Z]+-\\d+\\)"] }]
```

### `commentTypes`

The comment types to report: any of `"line"` (`//`), `"block"` (`/* */`) and `"jsdoc"` (`/** */`). Defaults to all three.

### `ignores`

Ignore comments on members with any of these traits, and report the rest. Prefix a trait with `!` to match declarations without it. Leave it out to report every member.

- `"exported"`: the module exports the class the member belongs to. A member of a class expression takes this from the variable the class is assigned to; anywhere else it is not exported. It counts as exported when declared with `export` or `export default`, or exported later with `export { name }`, `export default name` or `export =`.
- `"implements"`: the class the member belongs to has an `implements` clause.
- `"static"`: the member is `static`.
- `"public"`, `"protected"` or `"private"`: the member's accessibility. A member with no modifier is `public`, and a `#private` member is `private`.
- The kind of member: `"constructor"`, `"method"`, `"get"`, `"set"` or `"property"`. Accessor properties (`accessor x`) are `"property"`.

```js
"agent-comments/no-class-member-comments": ["error", {
  ignores: ["!implements", "protected", "private", "static", "constructor"],
}]
```

With those options the rule reports comments on the members that implement the class's interface, and ignores them on the constructor, static members, members only the class uses, and members of classes with no interface.

### `message`

Agents read the message in their tool output and people in their editor, so use it to say what your codebase does instead, such as where the docs belong.

The message to report in place of the rule's own, which is:

> Remove this comment on a class member. Make its name say it, or document the interface the class implements.

```js
"agent-comments/no-class-member-comments": ["error", { message: "Document the interface method instead." }]
```
