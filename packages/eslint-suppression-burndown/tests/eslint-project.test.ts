import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { main } from "../src/cli.js";
import { createGitHistory, type SuppressionHistory } from "../src/history.js";
import { createEslintProject } from "./support/eslint-project.js";
import { type GitRepository, removeRepositories } from "./support/git-repository.js";

const NOW = new Date("2026-12-05T12:00:00Z");

const BUILD_TIMEOUT = 120_000;

let project: GitRepository;

beforeAll(() => {
  project = createEslintProject();
}, BUILD_TIMEOUT);

afterAll(removeRepositories);

const report = (history: SuppressionHistory, ...argv: string[]): string => {
  const outcome = main(argv, { history, now: () => NOW });
  expect(outcome.stderr).toBe("");
  return outcome.stdout;
};

describe("a project linted and suppressed by real ESLint", () => {
  it("shows the trend since the suppressions file's first commit", () => {
    expect(report(project.history())).toMatchInlineSnapshot(`
      "## ESLint suppressions

      7 suppressed, down 8 (53%) since 2026-09-01.

      ███▆▆▆▃▃▃▃▁▁▁▁▅▅▂▂▂▁ 2026-09-01 to 2026-12-05

      | Rule | 2026-09-01 | Now | Change |
      | --- | ---: | ---: | ---: |
      | \`eqeqeq\` | 4 | 0 | -4 |
      | \`no-console\` | 5 | 2 | -3 |
      | \`agent-comments/no-statement-comments\` | 4 | 1 | -3 |
      | \`prefer-const\` | 2 | 0 | -2 |
      | \`curly\` | 0 | 4 | +4 |
      | Total | 15 | 7 | -8 |
      "
    `);
  });

  it("shows the change since a date", () => {
    expect(report(project.history(), "--from", "2026-11-01")).toMatchInlineSnapshot(`
      "## ESLint suppressions

      7 suppressed, no change since 2026-11-01.

      ▁▁▁▁▁▁█████▃▃▃▃▃▃▃▃▁ 2026-11-01 to 2026-12-05

      | Rule | 2026-11-01 | Now | Change |
      | --- | ---: | ---: | ---: |
      | \`agent-comments/no-statement-comments\` | 4 | 1 | -3 |
      | \`no-console\` | 3 | 2 | -1 |
      | \`curly\` | 0 | 4 | +4 |
      | Total | 7 | 7 | 0 |
      "
    `);
  });

  it("shows the change since a tag", () => {
    expect(report(project.history(), "--from", "v1")).toMatchInlineSnapshot(`
      "## ESLint suppressions

      7 suppressed, down 2 (22%) since the merge base with \`v1\`, 2026-10-01.

      ▅▅▅▅▅▅▁▁▁▁▁▁███▃▃▃▃▁ 2026-10-01 to 2026-12-05

      | Rule | \`v1\` | Now | Change |
      | --- | ---: | ---: | ---: |
      | \`agent-comments/no-statement-comments\` | 4 | 1 | -3 |
      | \`prefer-const\` | 2 | 0 | -2 |
      | \`no-console\` | 3 | 2 | -1 |
      | \`curly\` | 0 | 4 | +4 |
      | Total | 9 | 7 | -2 |
      "
    `);
  });

  it("shows only what a branch changed against main", () => {
    const branch = createGitHistory(project.worktree("search-cleanup"));
    expect(report(branch, "--from", "main", "--changed")).toMatchInlineSnapshot(`
      "## ESLint suppressions

      7 suppressed, down 1 (13%) since the merge base with \`main\`, 2026-11-20.

      █████████████████▁▁▁ 2026-11-20 to 2026-12-05

      | Rule | \`main\` | Now | Change |
      | --- | ---: | ---: | ---: |
      | \`no-console\` | 3 | 1 | -2 |
      | \`curly\` | 4 | 5 | +1 |
      | Total | 8 | 7 | -1 |
      "
    `);
  });

  it("shows one plugin's rules by file", () => {
    expect(report(project.history(), "--rules", "agent-comments/", "--by", "file"))
      .toMatchInlineSnapshot(`
      "## ESLint suppressions

      Counting only rules \`agent-comments/\`.

      1 suppressed, down 3 (75%) since 2026-09-01.

      ████████████████▁▁▁▁ 2026-09-01 to 2026-12-05

      | File | 2026-09-01 | Now | Change |
      | --- | ---: | ---: | ---: |
      | \`src/checkout/cart.js\` | 2 | 0 | -2 |
      | \`src/checkout/payment.js\` | 1 | 0 | -1 |
      | \`src/search/query.js\` | 1 | 1 | 0 |
      | Total | 4 | 1 | -3 |
      "
    `);
  });

  it("lists the biggest debt first", () => {
    expect(report(project.history(), "--by", "file", "--sort", "count")).toMatchInlineSnapshot(`
      "## ESLint suppressions

      7 suppressed, down 8 (53%) since 2026-09-01.

      ███▆▆▆▃▃▃▃▁▁▁▁▅▅▂▂▂▁ 2026-09-01 to 2026-12-05

      | File | 2026-09-01 | Now | Change |
      | --- | ---: | ---: | ---: |
      | \`src/search/query.js\` | 5 | 4 | -1 |
      | \`src/checkout/cart.js\` | 7 | 2 | -5 |
      | \`src/checkout/payment.js\` | 3 | 1 | -2 |
      | Total | 15 | 7 | -8 |
      "
    `);
  });

  it("gives the counts now for github-action-benchmark, with 0 for rules fixed since", () => {
    expect(report(project.history(), "--format", "benchmark")).toMatchInlineSnapshot(`
      "[
        {
          "name": "suppressions/agent-comments/no-statement-comments",
          "unit": "suppressions",
          "value": 1
        },
        {
          "name": "suppressions/curly",
          "unit": "suppressions",
          "value": 4
        },
        {
          "name": "suppressions/eqeqeq",
          "unit": "suppressions",
          "value": 0
        },
        {
          "name": "suppressions/no-console",
          "unit": "suppressions",
          "value": 2
        },
        {
          "name": "suppressions/prefer-const",
          "unit": "suppressions",
          "value": 0
        },
        {
          "name": "total/suppressions",
          "unit": "suppressions",
          "value": 7
        }
      ]
      "
    `);
  });
});
