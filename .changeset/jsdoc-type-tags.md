---
"eslint-plugin-agent-comments": minor
---

Add the `keepJSDocTypes` setting. Turned on for JavaScript files checked by TypeScript, it keeps JSDoc that carries types, such as `/** @type {Item[]} */`, `@typedef`, `@import` and `@param {string} name`, while the rules still report every other comment. It is off by default; see the "Keep JSDoc types in JavaScript" recipe.
