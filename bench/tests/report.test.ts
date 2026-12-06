import { describe, expect, it } from "vitest";

import {
  benchmarkEntries,
  compareRuns,
  DEFAULT_REPORT_OPTIONS,
  formatBenchmarkJson,
  formatCsv,
  formatMarkdown,
  measureRun,
} from "../src/report.js";

const a = new Map([
  ["statement", { comments: 3, lines: 4, characters: 80 }],
  ["trailing", { comments: 1, lines: 1, characters: 10 }],
]);

const b = new Map([
  ["statement", { comments: 1, lines: 1, characters: 20 }],
  ["trailing", { comments: 2, lines: 2, characters: 22 }],
]);

const one = (value: number) => ({ median: value, min: value, max: value });

const labels = { a: ["runs/a"], b: ["runs/b"], baseline: undefined };

describe("measureRun", () => {
  it("measures tokens as characters divided by characters per token, with a total", () => {
    expect(Object.fromEntries(measureRun(a))).toStrictEqual({
      statement: { comments: 3, lines: 4, tokens: 20 },
      trailing: { comments: 1, lines: 1, tokens: 3 },
      total: { comments: 4, lines: 5, tokens: 23 },
    });
  });

  it("takes the characters per token from its options", () => {
    const run = measureRun(a, { ...DEFAULT_REPORT_OPTIONS, charactersPerToken: 10 });
    expect([...run.values()].map((measures) => measures.tokens)).toStrictEqual([8, 1, 9]);
  });

  it("totals the rounded tokens of the categories, so the total adds up", () => {
    const halves = new Map([
      ["statement", { comments: 1, lines: 1, characters: 2 }],
      ["trailing", { comments: 1, lines: 1, characters: 2 }],
    ]);
    expect([...measureRun(halves).values()].map((measures) => measures.tokens)).toStrictEqual([
      1, 1, 2,
    ]);
  });
});

describe("compareRuns", () => {
  it("gives each category of one run a side, then the total", () => {
    const rows = compareRuns([a], [b]);
    expect(rows.map((row) => row.category)).toStrictEqual(["statement", "trailing", "total"]);
    expect(rows[0]).toStrictEqual({
      category: "statement",
      a: { comments: one(3), lines: one(4), tokens: one(20) },
      b: { comments: one(1), lines: one(1), tokens: one(5) },
    });
  });

  it("gives the median, lowest and highest over the runs of a side", () => {
    const rows = compareRuns([a, b, new Map()], [b]);
    const statement = rows.find((row) => row.category === "statement");
    expect(statement?.a.comments).toStrictEqual({ median: 1, min: 0, max: 3 });
  });

  it("takes the total's spread from each run's total, not from the category medians", () => {
    const rows = compareRuns([a, b], [b]);
    const total = rows.find((row) => row.category === "total");
    expect(total?.a.comments).toStrictEqual({ median: 3.5, min: 3, max: 4 });
  });

  it("includes a category only one side has, as zero on the other", () => {
    const rows = compareRuns([new Map()], [b]);
    expect(rows.map((row) => row.category)).toStrictEqual(["statement", "trailing", "total"]);
    expect(rows[0]?.a).toStrictEqual({ comments: one(0), lines: one(0), tokens: one(0) });
  });
});

describe("formatMarkdown", () => {
  it("writes a table with A, B and a signed delta for each metric", () => {
    expect(formatMarkdown(compareRuns([a], [b]), labels)).toBe(
      [
        "A, 1 run: `runs/a`",
        "",
        "B, 1 run: `runs/b`",
        "",
        "| Category | Comments A | Comments B | Comments delta | Lines A | Lines B | Lines delta | Tokens A | Tokens B | Tokens delta |",
        "| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |",
        "| statement | 3 | 1 | -2 | 4 | 1 | -3 | 20 | 5 | -15 |",
        "| trailing | 1 | 2 | +1 | 1 | 2 | +1 | 3 | 6 | +3 |",
        "| total | 4 | 3 | -1 | 5 | 3 | -2 | 23 | 11 | -12 |",
        "",
      ].join("\n"),
    );
  });

  it("gives the range of several runs and names the baseline", () => {
    const markdown = formatMarkdown(compareRuns([a, b], [b]), {
      a: ["runs/a1", "runs/a2"],
      b: ["runs/b"],
      baseline: "fixture",
    });
    expect(markdown).toContain("A, 2 runs: `runs/a1`, `runs/a2`");
    expect(markdown).toContain("Each run counts only the comments it added over `fixture`.");
    expect(markdown).toContain(
      "Each cell is the median over the runs, with the lowest and highest in brackets.",
    );
    expect(markdown).toContain("| statement | 2 (1–3) | 1 | -1 |");
  });
});

describe("formatCsv", () => {
  it("writes the median, lowest and highest of each side, and an unsigned delta of the medians", () => {
    expect(formatCsv(compareRuns([a, b], [b]))).toBe(
      [
        "category,comments_a_median,comments_a_min,comments_a_max,comments_b_median,comments_b_min,comments_b_max,comments_delta,lines_a_median,lines_a_min,lines_a_max,lines_b_median,lines_b_min,lines_b_max,lines_delta,tokens_a_median,tokens_a_min,tokens_a_max,tokens_b_median,tokens_b_min,tokens_b_max,tokens_delta",
        "statement,2,1,3,1,1,1,-1,2.5,1,4,1,1,1,-1.5,12.5,5,20,5,5,5,-7.5",
        "trailing,1.5,1,2,2,2,2,0.5,1.5,1,2,2,2,2,0.5,4.5,3,6,6,6,6,1.5",
        "total,3.5,3,4,3,3,3,-0.5,4,3,5,3,3,3,-1,17,11,23,11,11,11,-6",
        "",
      ].join("\n"),
    );
  });
});

describe("benchmarkEntries", () => {
  it("gives the comments of each category, then total comments, lines and tokens", () => {
    expect(benchmarkEntries(a)).toStrictEqual([
      { name: "comments/statement", unit: "comments", value: 3 },
      { name: "comments/trailing", unit: "comments", value: 1 },
      { name: "total/comments", unit: "comments", value: 4 },
      { name: "total/lines", unit: "lines", value: 5 },
      { name: "total/tokens", unit: "tokens", value: 23 },
    ]);
  });
});

describe("formatBenchmarkJson", () => {
  it("writes the entries as a JSON array", () => {
    const entries = benchmarkEntries(b);
    expect(JSON.parse(formatBenchmarkJson(entries))).toStrictEqual(entries);
  });
});
