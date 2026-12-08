---
"eslint-plugin-agent-comments": minor
---

Add `allow`, for comments a team keeps by convention, such as TODOs that cite a ticket. Every rule takes an `allow` option, and the `allow` setting applies to every rule that does not set its own. Each entry is a regular expression searched for anywhere in a comment's text: start it with `^` to match only at the start. A `//` comment that matches also keeps the `//` lines directly below it that start in the same column. With neither, nothing is allowed. A rule's `allow` replaces the setting, so `[]` stops one rule using it.

Unlike `directives`, which are for markers tools read, the comment below an allowed comment is reported and fixed as usual. `allow` patterns are compiled with the `u` flag. `directives` entries are compiled as before and still match only at the start of a comment's text. A pattern in either that does not compile throws an error naming the setting or option it is in.
