# agent-comments/no-enum-member-comments

📝 Disallow comments on enum members.

💼 This rule is enabled in the ✅ `recommended` config.

💡 This rule is manually fixable by [editor suggestions](https://eslint.org/docs/latest/use/core-concepts#rule-suggestions).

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

### `allow`

Regular expressions for comments to keep, such as ones that cite a ticket. Each is searched for anywhere in a comment's text, after any leading `*` and whitespace, so start one with `^` to match only at the start. A `//` comment that matches also keeps the `//` lines directly below it that start in the same column, so an explanation over several lines is kept whole. Without it, the rule uses the [`allow` setting](../../README.md#settings), and with neither, nothing is allowed. Set here, `allow` replaces the setting for this rule, so `[]` stops this rule using it.

```js
"agent-comments/no-enum-member-comments": ["error", { allow: ["^TODO\\([A-Z]+-\\d+\\)"] }]
```

### `commentTypes`

The comment types to report: any of `"line"` (`//`), `"block"` (`/* */`) and `"jsdoc"` (`/** */`). Defaults to all three.

### `ignores`

Ignore comments on enum members with any of these traits, and report the rest. Prefix a trait with `!` to match declarations without it. Leave it out to report every enum member.

- `"exported"`: the module exports the enum the member belongs to. It counts as exported when declared with `export` or `export default`, or exported later with `export { name }`, `export default name` or `export =`.

```js
"agent-comments/no-enum-member-comments": ["error", { ignores: ["exported"] }]
```

### `message`

Agents read the message in their tool output and people in their editor, so use it to say what your codebase does instead, such as where the docs belong.

The message to report in place of the rule's own, which is:

> Remove this comment on an enum member. Make its name say it.

```js
"agent-comments/no-enum-member-comments": ["error", { message: "Name the member so it needs no comment." }]
```
