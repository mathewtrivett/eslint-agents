# agent-comments/no-type-member-comments

📝 Disallow comments on members of interfaces and type literals.

💼 This rule is enabled in the ✅ `recommended` config.

💡 This rule is manually fixable by [editor suggestions](https://eslint.org/docs/latest/use/core-concepts#rule-suggestions).

<!-- end auto-generated rule header -->

Reports comments on the members of interfaces and object type literals: properties, methods, getters, setters, call and construct signatures, and index signatures. That includes object types written inline, such as a parameter's type.

A comment is on a declaration when it sits directly above it (or above its decorators or `export`), on its own line, with no blank line in between. Several comments stacked that way are all on it. This is how `eslint-plugin-jsdoc` attaches JSDoc, applied to every comment type.

## Rule details

Examples of **incorrect** code:

```ts
export interface Row {
  /** The row's id. */
  id: string;
}
```

```ts
type Point = {
  // Horizontal position.
  x: number;
};
```

Examples of **correct** code:

```ts
export interface Row {
  id: string;
}
```

## Options

### `allow`

Regular expressions for comments to keep, such as ones that cite a ticket. Each is searched for anywhere in a comment's text, after any leading `*` and whitespace, so start one with `^` to match only at the start. A `//` comment that matches also keeps the `//` lines directly below it that start in the same column, so an explanation over several lines is kept whole. Without it, the rule uses the [`allow` setting](../../README.md#settings), and with neither, nothing is allowed. Set here, `allow` replaces the setting for this rule, so `[]` stops this rule using it.

```js
"agent-comments/no-type-member-comments": ["error", { allow: ["^TODO\\([A-Z]+-\\d+\\)"] }]
```

### `commentTypes`

The comment types to report: any of `"line"` (`//`), `"block"` (`/* */`) and `"jsdoc"` (`/** */`). Defaults to all three.

### `ignores`

Ignore comments on type members with any of these traits, and report the rest. Prefix a trait with `!` to match declarations without it. Leave it out to report every type member.

- `"exported"`: the module exports the declaration the member belongs to. It counts as exported when declared with `export` or `export default`, or exported later with `export { name }`, `export default name` or `export =`. That declaration is the interface or type alias the member is in, nested object types included. For an object type written elsewhere, such as a parameter's type, it is the module-level function, variable or class the type is written in. An object type inside a body belongs to no declaration, so it is not exported.
- The kind of member: `"property"`, `"method"`, `"get"`, `"set"`, `"call"`, `"construct"` or `"index"`.

```js
"agent-comments/no-type-member-comments": ["error", { ignores: ["exported"] }]
```

With that option the rule ignores comments on the members of exported interfaces and type aliases, and of the object types in exported functions' signatures, which document a module's contract, and reports them everywhere else.

### `message`

Agents read the message in their tool output and people in their editor, so use it to say what your codebase does instead, such as where the docs belong.

The message to report in place of the rule's own, which is:

> Remove this comment on a type member. Make its name say it.

```js
"agent-comments/no-type-member-comments": ["error", { message: "Name the property so it needs no comment." }]
```
