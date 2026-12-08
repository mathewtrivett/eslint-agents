import { describe, expect, it } from "vitest";

import { countSuppressions, parseList, parseSuppressions } from "../src/suppressions.js";

const text = JSON.stringify({
  "src/checkout/pay.ts": {
    "agent-comments/no-comments": { count: 3 },
    "no-console": { count: 1 },
  },
  "src/cart.ts": { "agent-comments/no-statement-comments": { count: 2 } },
});

const everything = { rules: [], files: [] };

describe("parseSuppressions", () => {
  it("reads one entry per file and rule", () => {
    expect(parseSuppressions(text, "s.json")).toStrictEqual([
      { file: "src/checkout/pay.ts", rule: "agent-comments/no-comments", count: 3 },
      { file: "src/checkout/pay.ts", rule: "no-console", count: 1 },
      { file: "src/cart.ts", rule: "agent-comments/no-statement-comments", count: 2 },
    ]);
  });

  it.each([["[]"], ['{"a.ts": 1}'], ['{"a.ts": {"no-var": {"count": -1}}}']])(
    "rejects %s",
    (bad) => {
      expect(() => parseSuppressions(bad, "s.json")).toThrow(/s\.json/);
    },
  );
});

describe("countSuppressions", () => {
  const suppressions = parseSuppressions(text, "s.json");

  it("adds up the counts of each rule", () => {
    expect(Object.fromEntries(countSuppressions(suppressions, everything, "rule"))).toStrictEqual({
      "agent-comments/no-comments": 3,
      "no-console": 1,
      "agent-comments/no-statement-comments": 2,
    });
  });

  it("adds up the counts of each file", () => {
    expect(Object.fromEntries(countSuppressions(suppressions, everything, "file"))).toStrictEqual({
      "src/checkout/pay.ts": 4,
      "src/cart.ts": 2,
    });
  });

  it("adds up the counts of each plugin, with core rules under eslint", () => {
    expect(Object.fromEntries(countSuppressions(suppressions, everything, "plugin"))).toStrictEqual(
      { "agent-comments": 5, eslint: 1 },
    );
  });

  it("keeps a scoped plugin's scope in its name", () => {
    const scoped = parseSuppressions(
      JSON.stringify({ "a.ts": { "@typescript-eslint/no-explicit-any": { count: 2 } } }),
      "s.json",
    );
    expect(Object.fromEntries(countSuppressions(scoped, everything, "plugin"))).toStrictEqual({
      "@typescript-eslint": 2,
    });
  });

  it("counts only the rules named, or the rules of a plugin prefix", () => {
    const counts = countSuppressions(
      suppressions,
      { rules: ["agent-comments/", "no-var"], files: [] },
      "file",
    );
    expect(Object.fromEntries(counts)).toStrictEqual({
      "src/checkout/pay.ts": 3,
      "src/cart.ts": 2,
    });
  });

  it("counts only the files that match a glob", () => {
    const counts = countSuppressions(
      suppressions,
      { rules: [], files: ["src/checkout/**"] },
      "rule",
    );
    expect(Object.fromEntries(counts)).toStrictEqual({
      "agent-comments/no-comments": 3,
      "no-console": 1,
    });
  });
});

describe("parseList", () => {
  it("splits on commas, spaces and new lines", () => {
    expect(parseList("a, b\nc  d,")).toStrictEqual(["a", "b", "c", "d"]);
  });
});
