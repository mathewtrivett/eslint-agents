# eslint-plugin-agent-comments

ESLint rules that ban comments by where they sit in the code: file headers,
trailing comments, narration inside function bodies, doc comments on
internal declarations, and doc comments that restate an interface. Each
project chooses which places to ban in which files, with ESLint's usual
`files`, `ignores` and severities.

Rules use the `agent-comments/` prefix. Not yet released.

Draft. The rules and principles are in [docs/design.md](docs/design.md).

## Licence

[MIT](LICENSE)
