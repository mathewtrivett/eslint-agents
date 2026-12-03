# agent-comments/no-variable-comments

📝 Disallow comments on module-level variables.

<!-- end auto-generated rule header -->

Reports comments on module-level variables: those declared at the top of a module or namespace, not inside a function or class. A variable whose value is a function or class is covered by `no-function-comments` or `no-class-comments` instead, and a variable inside a function by `no-statement-comments`.

A comment is on a declaration when it sits directly above it (or above its decorators or `export`), on its own line, with no blank line in between. Several comments stacked that way are all on it. This is how `eslint-plugin-jsdoc` attaches JSDoc, applied to every comment type.

## Rule details

Examples of **incorrect** code:

```ts
/** The retry limit. */
const limit = 3;
```

```ts
// Seconds.
export const timeout = 30;
```

Examples of **correct** code:

```ts
const retryLimit = 3;
```

```ts
export const timeoutSeconds = 30;
```

## Options

### `commentTypes`

The comment types to report: any of `"line"` (`//`), `"block"` (`/* */`) and `"jsdoc"` (`/** */`). Defaults to all three.

### `exported`

`true` reports only declarations the module exports; `false` only those it does not. A declaration counts as exported when it is declared with `export` or `export default`, or exported later with `export { name }`, `export default name` or `export =`. Leave it out to report both.

### `kind`

Only variables declared with these keywords: any of `"const"`, `"let"` and `"var"`. Leave it out to report all three.

```js
"agent-comments/no-variable-comments": ["error", { exported: false, kind: ["const"] }]
```
