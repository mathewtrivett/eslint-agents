import { describe, expect, it } from "vitest";
import {
  diffByRule,
  findIncreases,
  followRenames,
  sameSuppressions,
} from "../src/suppression-changes.js";
import type { Suppressions } from "../src/suppressions.js";

const base: Suppressions = [
  { file: "a.js", rule: "agent-comments/no-comments", count: 2 },
  { file: "a.js", rule: "no-console", count: 1 },
  { file: "b.js", rule: "agent-comments/no-comments", count: 4 },
];

describe("findIncreases", () => {
  it("finds nothing when counts stay or fall", () => {
    const head: Suppressions = [
      { file: "a.js", rule: "agent-comments/no-comments", count: 1 },
      { file: "b.js", rule: "agent-comments/no-comments", count: 4 },
    ];
    expect(findIncreases(base, head)).toEqual([]);
  });

  it("finds a higher count", () => {
    const head: Suppressions = [{ file: "a.js", rule: "no-console", count: 2 }];
    expect(findIncreases(base, head)).toEqual([
      { file: "a.js", rule: "no-console", base: 1, head: 2 },
    ]);
  });

  it("finds a new file entry", () => {
    const head: Suppressions = [{ file: "c.js", rule: "no-console", count: 1 }];
    expect(findIncreases(base, head)).toEqual([
      { file: "c.js", rule: "no-console", base: 0, head: 1 },
    ]);
  });

  it("finds a new rule entry in a known file", () => {
    const head: Suppressions = [{ file: "b.js", rule: "no-console", count: 1 }];
    expect(findIncreases(base, head)).toEqual([
      { file: "b.js", rule: "no-console", base: 0, head: 1 },
    ]);
  });
});

describe("diffByRule", () => {
  it("lists the rules whose totals changed, sorted by rule, with a total", () => {
    const head: Suppressions = [
      { file: "a.js", rule: "no-console", count: 1 },
      { file: "b.js", rule: "agent-comments/no-comments", count: 3 },
      { file: "b.js", rule: "no-debugger", count: 1 },
    ];
    expect(diffByRule(base, head)).toEqual({
      rules: [
        { rule: "agent-comments/no-comments", before: 6, after: 3, change: -3 },
        { rule: "no-debugger", before: 0, after: 1, change: 1 },
      ],
      total: { before: 7, after: 5, change: -2 },
    });
  });

  it("has no rows and a zero change when nothing changed", () => {
    expect(diffByRule(base, base)).toEqual({
      rules: [],
      total: { before: 7, after: 7, change: 0 },
    });
  });
});

describe("followRenames", () => {
  it("moves a renamed file's counts to its new path", () => {
    const renamed = followRenames(base, new Map([["a.js", "c.js"]]));
    expect(renamed.map((entry) => entry.file)).toEqual(["c.js", "c.js", "b.js"]);
    expect(findIncreases(renamed, [{ file: "c.js", rule: "no-console", count: 1 }])).toEqual([]);
  });
});

describe("sameSuppressions", () => {
  it("is true for the same entries in another order", () => {
    expect(sameSuppressions(base, base.toReversed())).toBe(true);
  });

  it("is false when a count differs", () => {
    expect(sameSuppressions(base, base.slice(1))).toBe(false);
  });
});
