# agent-comments/no-trailing-comments

📝 Disallow a comment on the same line as code.

💼 This rule is enabled in the ✅ `recommended` config.

<!-- end auto-generated rule header -->

A comment on the same line as code usually explains a value or a step that a clearer name would explain instead.

This rule does the same job as ESLint's core `no-inline-comments`, but uses this plugin's directive list, so pragmas such as `/* @__PURE__ */` and `// eslint-disable-line` pass. Turn `no-inline-comments` off when you use it.

## Rule details

Examples of **incorrect** code:

```ts
const timeout = 30; // seconds
```

```ts
retry(/* attempts */ 3);
```

Examples of **correct** code:

```ts
const timeoutSeconds = 30;
```

```ts
const value = /* @__PURE__ */ create();
```

## Options

### `commentTypes`

The comment types to report: any of `"line"` (`//`), `"block"` (`/* */`) and `"jsdoc"` (`/** */`). Defaults to all three.

```js
"agent-comments/no-trailing-comments": ["error", { commentTypes: ["line", "block"] }]
```
