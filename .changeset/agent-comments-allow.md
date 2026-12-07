---
"eslint-plugin-agent-comments": minor
---

Add `allow`, for comments a team keeps by convention, such as TODOs that cite a ticket. Every rule takes an `allow` option, and the `allow` setting applies to every rule that does not set its own. Each entry is a regular expression matched against the start of a comment's text. A `//` comment that matches also keeps the `//` lines directly below it that start in the same column. A rule's `allow` replaces the setting, so `[]` allows nothing, and with neither nothing is allowed.

Unlike `directives`, which are for markers tools read, the comment below an allowed comment is reported and fixed as usual. `directives` is unchanged.
