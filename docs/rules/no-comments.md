# agent-comments/no-comments

📝 Disallow every comment, or the comments on and in the nodes that `contexts` selects.

<!-- end auto-generated rule header -->

With no options, reports every comment in the file, for files that should have none, such as tests, fixtures, stories and generated code. With `contexts`, reports only the comments on and in the nodes the selectors match. Directives always pass.

## Rule details

Examples of **incorrect** code, with `"agent-comments/no-comments": "error"`:

```ts
// checks the total
it("adds the prices", () => {
  expect(total(items)).toBe(300);
});
```

Examples of **correct** code:

```ts
it("adds the prices", () => {
  // @ts-expect-error the fixture is partial
  expect(total(items)).toBe(300);
});
```

## Options

### `contexts`

[ESLint selectors](https://eslint.org/docs/latest/extend/selectors) for the nodes whose comments to report, as in `eslint-plugin-jsdoc`. Each entry is a selector string, or an object with `context` and an optional `message`. A comment is on a node when it sits inside it, or directly before it (or before the `export` around it). When a comment matches several entries, the first entry's message is used.

```js
"agent-comments/no-comments": ["error", {
  contexts: [
    "TSTypeAliasDeclaration",
    { context: "CallExpression[callee.name='it']", message: "Name the test so it needs no comment." },
  ],
}]
```

### `commentTypes`

The comment types to report: any of `"line"` (`//`), `"block"` (`/* */`) and `"jsdoc"` (`/** */`). Defaults to all three.

```js
"agent-comments/no-comments": ["error", { commentTypes: ["jsdoc"] }]
```
