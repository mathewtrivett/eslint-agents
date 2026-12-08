# agent-comments/no-type-comments

📝 Disallow comments on interfaces and type aliases.

💼 This rule is enabled in the ✅ `recommended` config.

💡 This rule is manually fixable by [editor suggestions](https://eslint.org/docs/latest/use/core-concepts#rule-suggestions).

<!-- end auto-generated rule header -->

Reports comments on types: interfaces and type aliases, including `declare` ones. Comments on their members are covered by `no-type-member-comments`.

A comment is on a declaration when it sits directly above it (or above its decorators or `export`), on its own line, with no blank line in between. Several comments stacked that way are all on it. This is how `eslint-plugin-jsdoc` attaches JSDoc, applied to every comment type.

## Rule details

Examples of **incorrect** code:

```ts
/** A stored row. */
export interface Row {
  id: string;
}
```

```ts
// An amount in cents.
export type Amount = number;
```

Examples of **correct** code:

```ts
export interface Row {
  id: string;
}
```

```ts
export type AmountInCents = number;
```

## Options

### `allow`

Regular expressions for comments to keep, such as ones that cite a ticket. Each is searched for anywhere in a comment's text, after any leading `*` and whitespace, so start one with `^` to match only at the start. A `//` comment that matches also keeps the `//` lines directly below it that start in the same column, so an explanation over several lines is kept whole. Without it, the rule uses the [`allow` setting](../../README.md#settings), and with neither, nothing is allowed. Set here, `allow` replaces the setting for this rule, so `[]` stops this rule using it.

```js
"agent-comments/no-type-comments": ["error", { allow: ["^TODO\\([A-Z]+-\\d+\\)"] }]
```

### `commentTypes`

The comment types to report: any of `"line"` (`//`), `"block"` (`/* */`) and `"jsdoc"` (`/** */`). Defaults to all three.

### `ignores`

Ignore comments on types with any of these traits, and report the rest. Prefix a trait with `!` to match declarations without it. Leave it out to report every type.

- `"exported"`: the module exports the type. It counts as exported when declared with `export` or `export default`, or exported later with `export { name }`, `export default name` or `export =`.
- `"interface"` or `"typeAlias"`: the kind of type, named as typescript-eslint's `naming-convention` names them.

```js
"agent-comments/no-type-comments": ["error", { ignores: ["exported"] }]
```

### `message`

Agents read the message in their tool output and people in their editor, so use it to say what your codebase does instead, such as where the docs belong.

The message to report in place of the rule's own, which is:

> Remove this comment on a type. Make its name and members say it.

```js
"agent-comments/no-type-comments": ["error", { message: "Name the type so it needs no comment." }]
```
