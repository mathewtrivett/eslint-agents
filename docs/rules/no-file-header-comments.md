# agent-comments/no-file-header-comments

📝 Disallow a comment before the file's first statement that is not that statement's JSDoc.

💼 This rule is enabled in the ✅ `recommended` config.

<!-- end auto-generated rule header -->

A comment before a file's first statement usually describes the whole module: what it is for, who wrote it, or notes that went stale long ago. Agents add these readily. Say it on the declaration it describes, or in a README, instead.

The JSDoc attached to the first statement is not a file header, and neither are directives, licence comments (`/*!`, `@license`, `@preserve`) and shebangs.

## Rule details

Examples of **incorrect** code:

```ts
// Helpers for formatting money.
export function formatMoney(amount: number) {}
```

```ts
/**
 * @fileoverview Money helpers.
 */

/** Formats an amount in the account's currency. */
export function formatMoney(amount: number) {}
```

Examples of **correct** code:

```ts
/** Formats an amount in the account's currency. */
export function formatMoney(amount: number) {}
```

```ts
#!/usr/bin/env node
/* eslint-disable no-console */
console.log("ready");
```

## Options

### `commentTypes`

The comment types to report: any of `"line"` (`//`), `"block"` (`/* */`) and `"jsdoc"` (`/** */`). Defaults to all three.

```js
"agent-comments/no-file-header-comments": ["error", { commentTypes: ["line", "block"] }]
```

## When not to use it

When a project requires header comments, such as copyright notices that are not marked `@license`.
