---
"eslint-plugin-agent-comments": minor
---

Stop reporting JSDoc that carries types in JavaScript files, such as `/** @type {Item[]} */`, `@typedef`, `@import` and `@param {string} name`, since TypeScript reads types from them there. The new `typeTags` setting lists the tags; `[]` turns the exemption off. TypeScript files are unchanged.
