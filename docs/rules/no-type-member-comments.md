# agent-comments/no-type-member-comments

📝 Disallow comments on members of interfaces and type literals.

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

### `commentTypes`

The comment types to report: any of `"line"` (`//`), `"block"` (`/* */`) and `"jsdoc"` (`/** */`). Defaults to all three.

### `exported`

`true` reports only members of interfaces and type aliases the module exports; `false` only members of interfaces and type aliases it does not. Exported means declared with `export` or `export default`, or exported later with `export { name }`, `export default name` or `export =`. Leave it out to report both.

A member of an object type nested inside a type alias belongs to that alias. A member of an inline object type outside any interface or type alias, such as a parameter's type, matches only when `exported` is left out.

### `kind`

Only members of these kinds: any of `"property"`, `"method"`, `"get"`, `"set"`, `"call"`, `"construct"` and `"index"`.

```js
"agent-comments/no-type-member-comments": ["error", { exported: false }]
```

With that option the rule allows comments on the members of exported interfaces and type aliases, which document a module's contract, and reports them everywhere else.
