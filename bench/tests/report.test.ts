import { describe, expect, it } from "vitest";

import {
  benchmarkEntries,
  compareTallies,
  DEFAULT_REPORT_OPTIONS,
  formatCsv,
  formatBenchmarkJson,
  formatMarkdown,
} from "../src/report.js";

const a = new Map([
  ["statement", { comments: 3, lines: 4, characters: 80 }],
  ["trailing", { comments: 1, lines: 1, characters: 10 }],
]);

const b = new Map([
  ["statement", { comments: 1, lines: 1, characters: 20 }],
  ["trailing", { comments: 2, lines: 2, characters: 22 }],
]);

describe("compareTallies", () => {
  it("measures tokens as characters divided by characters per token, with a total row", () => {
    expect(compareTallies(a, b)).toEqual([
      {
        category: "statement",
        a: { comments: 3, lines: 4, tokens: 20 },
        b: { comments: 1, lines: 1, tokens: 5 },
      },
      {
        category: "trailing",
        a: { comments: 1, lines: 1, tokens: 3 },
        b: { comments: 2, lines: 2, tokens: 6 },
      },
      {
        category: "total",
        a: { comments: 4, lines: 5, tokens: 23 },
        b: { comments: 3, lines: 3, tokens: 11 },
      },
    ]);
  });

  it("takes the characters per token from its options", () => {
    const rows = compareTallies(a, b, { ...DEFAULT_REPORT_OPTIONS, charactersPerToken: 10 });
    expect(rows.map((row) => row.a.tokens)).toEqual([8, 1, 9]);
  });

  it("totals the rounded tokens of the rows, so the total row adds up", () => {
    const halves = new Map([
      ["statement", { comments: 1, lines: 1, characters: 2 }],
      ["trailing", { comments: 1, lines: 1, characters: 2 }],
    ]);
    const rows = compareTallies(halves, halves);
    expect(rows.map((row) => row.a.tokens)).toEqual([1, 1, 2]);
  });

  it("includes a category only one side has", () => {
    const rows = compareTallies(new Map(), b);
    expect(rows.map((row) => row.category)).toEqual(["statement", "trailing", "total"]);
    expect(rows[0]?.a).toEqual({ comments: 0, lines: 0, tokens: 0 });
  });
});

describe("formatMarkdown", () => {
  it("writes a table with A, B and a signed delta for each metric", () => {
    expect(formatMarkdown(compareTallies(a, b), { a: "runs/a", b: "runs/b" })).toBe(
      [
        "A: `runs/a`",
        "",
        "B: `runs/b`",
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
});

describe("formatCsv", () => {
  it("writes one row per category with unsigned deltas", () => {
    expect(formatCsv(compareTallies(a, b))).toBe(
      [
        "category,comments_a,comments_b,comments_delta,lines_a,lines_b,lines_delta,tokens_a,tokens_b,tokens_delta",
        "statement,3,1,-2,4,1,-3,20,5,-15",
        "trailing,1,2,1,1,2,1,3,6,3",
        "total,4,3,-1,5,3,-2,23,11,-12",
        "",
      ].join("\n"),
    );
  });
});

describe("benchmarkEntries", () => {
  it("gives the comments of each category, then total comments, lines and tokens", () => {
    expect(benchmarkEntries(a)).toEqual([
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
    expect(JSON.parse(formatBenchmarkJson(entries))).toEqual(entries);
  });
});
