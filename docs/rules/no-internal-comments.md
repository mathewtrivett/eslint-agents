# agent-comments/no-internal-comments

📝 Disallow JSDoc on a function, class, variable or class member that is not exported.

💼 This rule is enabled in the ✅ `recommended` config.

<!-- end auto-generated rule header -->

JSDoc documents a contract: what callers can rely on. A function, class or variable that the module does not export has no callers outside the module, so JSDoc on it is narration. Reports JSDoc on:

- a function declaration, `declare function` or class that is not exported, at any depth
- a module-level variable that is not exported
- a member of a class that is not exported

A declaration exported later in the file, with `export { name }` or `export default name`, counts as exported.

## Rule details

Examples of **incorrect** code:

```ts
/** Rounds to two decimal places. */
function round(value: number) {}
```

```ts
/** The retry limit. */
const limit = 3;
```

Examples of **correct** code:

```ts
/** Rounds an amount to the currency's minor unit. */
export function round(value: number) {}
```

```ts
/** Rounds an amount to the currency's minor unit. */
function round(value: number) {}

export { round };
```

## Options

### `commentTypes`

The comment types to report: any of `"line"` (`//`), `"block"` (`/* */`) and `"jsdoc"` (`/** */`). Defaults to all three.

```js
"agent-comments/no-internal-comments": ["error", { commentTypes: ["line", "block"] }]
```
