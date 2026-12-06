---
"eslint-plugin-agent-comments": patch
"eslint-plugin-agent-types": patch
---

Rules set their default options only in `meta.defaultOptions`. The deprecated top-level `defaultOptions`, which only ESLint 8 read, is gone.
