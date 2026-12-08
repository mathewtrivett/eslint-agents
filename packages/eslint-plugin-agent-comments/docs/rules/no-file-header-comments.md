# agent-comments/no-file-header-comments

📝 Disallow a comment before the file's first statement that is not attached to a declaration.

💼 This rule is enabled in the ✅ `recommended` config.

💡 This rule is manually fixable by [editor suggestions](https://eslint.org/docs/latest/use/core-concepts#rule-suggestions).

<!-- end auto-generated rule header -->

A comment before a file's first statement usually describes the whole module: what it is for, who wrote it, or notes that went stale. Say it in a README, or on the declaration it describes.

A comment directly above the first declaration belongs to that declaration, and the declaration's own rule covers it. Directives, licence comments (`/*!`, `@license`, `@preserve`) and shebangs are never reported.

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

import { round } from "./round";
```

Examples of **correct** code:

```ts
export function formatMoney(amount: number) {}
```

```ts
#!/usr/bin/env node
/* eslint-disable no-console */
console.log("ready");
```

## Options

### `allow`

Regular expressions for comments to keep, such as ones that cite a ticket. Each is searched for anywhere in a comment's text, after any leading `*` and whitespace, so start one with `^` to match only at the start. A `//` comment that matches also keeps the `//` lines directly below it that start in the same column, so an explanation over several lines is kept whole. Without it, the rule uses the [`allow` setting](../../README.md#settings), and with neither, nothing is allowed. Set here, `allow` replaces the setting for this rule, so `[]` stops this rule using it.

```js
"agent-comments/no-file-header-comments": ["error", { allow: ["^TODO\\([A-Z]+-\\d+\\)"] }]
```

### `commentTypes`

The comment types to report: any of `"line"` (`//`), `"block"` (`/* */`) and `"jsdoc"` (`/** */`). Defaults to all three.

```js
"agent-comments/no-file-header-comments": ["error", { commentTypes: ["line", "block"] }]
```

## When not to use it

When a project requires header comments, such as copyright notices that are not marked `@license`.

### `message`

Agents read the message in their tool output and people in their editor, so use it to say what your codebase does instead, such as where the docs belong.

The message to report in place of the rule's own, which is:

> Remove this file header comment, or move what it says onto the declaration it describes.

```js
"agent-comments/no-file-header-comments": ["error", { message: "Put what this file is for in its name." }]
```
