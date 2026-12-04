---
"eslint-plugin-agent-comments": minor
---

Add two configurations. `recommended` bans comments in bodies, trailing comments, and comments on declarations the module does not export, and leaves file headers alone. `strict` bans every comment. Each registers the plugin, so `export default [agentComments.configs.recommended]` works on its own.
