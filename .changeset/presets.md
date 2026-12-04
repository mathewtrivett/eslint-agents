---
"eslint-plugin-agent-comments": minor
---

Add two configurations. `recommended` bans file headers, comments in bodies, trailing comments, and comments on declarations the module does not export, so only the exported contract keeps its comments. `strict` bans every comment. Each registers the plugin, so `export default [agentComments.configs.recommended]` works on its own.
