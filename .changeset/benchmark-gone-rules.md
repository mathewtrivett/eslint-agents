---
"eslint-suppression-burndown": minor
---

`--format benchmark` writes 0 for each rule or file that was in the suppressions file's history and is not now, so its chart ends at 0 instead of at its last count. It now reads that history, so the checkout needs `fetch-depth: 0`.
