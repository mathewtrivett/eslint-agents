import { describe, expect, it } from "vitest";
import {
  compareRules,
  filesWithFewerSuppressions,
  findIncreases,
  sameSuppressions,
} from "../src/ratchet.js";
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

describe("compareRules", () => {
  it("lists the rules whose totals changed, sorted by rule", () => {
    const head: Suppressions = [
      { file: "a.js", rule: "no-console", count: 1 },
      { file: "b.js", rule: "agent-comments/no-comments", count: 3 },
      { file: "b.js", rule: "no-debugger", count: 1 },
    ];
    expect(compareRules(base, head)).toEqual([
      { rule: "agent-comments/no-comments", base: 6, head: 3 },
      { rule: "no-debugger", base: 0, head: 1 },
    ]);
  });
});

describe("filesWithFewerSuppressions", () => {
  it("lists files whose totals fell, including removed files", () => {
    const head: Suppressions = [
      { file: "a.js", rule: "agent-comments/no-comments", count: 2 },
      { file: "a.js", rule: "no-console", count: 2 },
    ];
    expect(filesWithFewerSuppressions(base, head)).toEqual(["b.js"]);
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
