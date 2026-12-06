# eslint-suppression-burndown

## 0.2.0

### Minor Changes

- 03c72e1: `--format benchmark` writes 0 for each rule or file that the latest change to the suppressions file removed, so its chart ends at 0 instead of at its last count. It now reads the file's history, so the checkout needs `fetch-depth: 0`. With `--from`, it also writes 0 for rules finished since that date or commit, to record 0s a chart missed.

## 0.1.0

### Minor Changes

- 3f96897: Add `eslint-suppression-burndown`, a CLI that shows ESLint's bulk suppressions going down over time, by rule or by file, from the suppressions file's git history.
