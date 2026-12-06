---
"eslint-suppression-burndown": minor
---

`--format benchmark` writes 0 for each rule or file that the latest change to the suppressions file removed, so its chart ends at 0 instead of at its last count. It now reads the file's history, so the checkout needs `fetch-depth: 0`. With `--from`, it also writes 0 for rules finished since that date or commit, to record 0s a chart missed.
