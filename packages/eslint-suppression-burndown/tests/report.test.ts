import { describe, expect, it } from "vitest";

import { compareCounts } from "../src/burndown.js";
import {
  benchmarkEntries,
  type Burndown,
  formatBenchmark,
  formatJson,
  formatMarkdown,
  sparkline,
} from "../src/report.js";

const comparison = compareCounts(
  new Map([
    ["no-var", 10],
    ["no-console", 5],
  ]),
  new Map([
    ["no-var", 2],
    ["no-console", 5],
  ]),
);

const trend: Burndown = {
  grouping: "rule",
  selection: { rules: [], files: [] },
  from: { date: "2026-10-01T00:00:00.000Z" },
  to: "2026-12-05T10:00:00.000Z",
  comparison,
  series: [
    { date: "2026-10-01T00:00:00.000Z", total: 15 },
    { date: "2026-11-01T00:00:00.000Z", total: 11 },
    { date: "2026-12-05T10:00:00.000Z", total: 7 },
  ],
};

describe("sparkline", () => {
  it("scales the values from the lowest to the highest block", () => {
    expect(sparkline([15, 11, 7])).toBe("█▅▁");
  });

  it("draws equal values at the lowest block", () => {
    expect(sparkline([3, 3])).toBe("▁▁");
  });
});

describe("formatMarkdown", () => {
  it("writes the trend: the total, the line and a row per rule", () => {
    expect(formatMarkdown(trend)).toBe(
      [
        "## ESLint suppressions",
        "",
        "7 suppressed, down 8 (53%) since 2026-10-01.",
        "",
        "██████████▅▅▅▅▅▅▅▅▅▁ 2026-10-01 to 2026-12-05",
        "",
        "| Rule | 2026-10-01 | Now | Change |",
        "| --- | ---: | ---: | ---: |",
        "| `no-var` | 10 | 2 | -8 |",
        "| `no-console` | 5 | 5 | 0 |",
        "| Total | 15 | 7 | -8 |",
        "",
      ].join("\n"),
    );
  });

  it("names the files and rules it counts, and heads the table by file", () => {
    const markdown = formatMarkdown({
      ...trend,
      grouping: "file",
      selection: { rules: ["agent-comments/"], files: ["src/checkout/**"] },
    });
    expect(markdown).toContain("Counting only rules `agent-comments/` in files `src/checkout/**`.");
    expect(markdown).toContain("| File | 2026-10-01 | Now | Change |");
  });

  it("compares with a revision's merge base, headed by the revision", () => {
    const markdown = formatMarkdown({
      ...trend,
      from: { date: "2026-10-01T00:00:00.000Z", revision: "origin/main", commit: "abc1234" },
    });
    expect(markdown).toContain(
      "7 suppressed, down 8 (53%) since the merge base with `origin/main`, 2026-10-01.",
    );
    expect(markdown).toContain("| Rule | `origin/main` | Now | Change |");
  });

  it("leaves out the table when there are no rows", () => {
    const markdown = formatMarkdown({
      ...trend,
      comparison: { rows: [], total: { before: 2, after: 2, change: 0 } },
      series: [{ date: "2026-12-05T10:00:00.000Z", total: 2 }],
    });
    expect(markdown).toBe("## ESLint suppressions\n\n2 suppressed, no change since 2026-10-01.\n");
  });
});

describe("formatJson", () => {
  it("writes the burndown as JSON", () => {
    expect(JSON.parse(formatJson(trend))).toStrictEqual(trend);
  });
});

describe("benchmarkEntries", () => {
  it("gives each name, then the total, smaller is better", () => {
    const counts = new Map([
      ["no-var", 2],
      ["no-console", 5],
      ["eqeqeq", 0],
    ]);
    expect(benchmarkEntries(counts)).toStrictEqual([
      { name: "suppressions/eqeqeq", unit: "suppressions", value: 0 },
      { name: "suppressions/no-console", unit: "suppressions", value: 5 },
      { name: "suppressions/no-var", unit: "suppressions", value: 2 },
      { name: "total/suppressions", unit: "suppressions", value: 7 },
    ]);
  });

  it("gives only the total when there are no names", () => {
    expect(benchmarkEntries(new Map())).toStrictEqual([
      { name: "total/suppressions", unit: "suppressions", value: 0 },
    ]);
  });
});

describe("formatBenchmark", () => {
  it("writes the entries as a JSON array", () => {
    const counts = new Map([["no-var", 2]]);
    expect(JSON.parse(formatBenchmark(counts))).toStrictEqual(benchmarkEntries(counts));
  });
});
