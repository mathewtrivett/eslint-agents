import { describe, expect, it } from "vitest";
import {
  parseRuleFilter,
  parseSuppressions,
  selectRules,
  totalCount,
} from "../src/suppressions.js";

const FILE = JSON.stringify({
  "src/a.js": { "agent-comments/no-comments": { count: 2 }, "no-console": { count: 1 } },
  "src/b.js": { "agent-comments/no-trailing-comments": { count: 3 } },
});

describe("parseSuppressions", () => {
  it("lists one entry per file and rule", () => {
    expect(parseSuppressions(FILE, "test")).toEqual([
      { file: "src/a.js", rule: "agent-comments/no-comments", count: 2 },
      { file: "src/a.js", rule: "no-console", count: 1 },
      { file: "src/b.js", rule: "agent-comments/no-trailing-comments", count: 3 },
    ]);
  });

  it("reads an empty file as no suppressions", () => {
    expect(parseSuppressions("{}", "test")).toEqual([]);
  });

  it.each([
    ["[]", "needs an object of files"],
    ['{ "a.js": 1 }', '"a.js" needs an object of rules'],
    ['{ "a.js": { "no-console": {} } }', 'needs a whole-number "count"'],
    ['{ "a.js": { "no-console": { "count": -1 } } }', 'needs a whole-number "count"'],
  ])("rejects %s", (text, message) => {
    expect(() => parseSuppressions(text, "test")).toThrow(message);
  });
});

describe("parseRuleFilter", () => {
  it("splits on commas, spaces and new lines", () => {
    expect(parseRuleFilter("agent-comments/, no-console\n  no-debugger ")).toEqual([
      "agent-comments/",
      "no-console",
      "no-debugger",
    ]);
  });

  it("reads an empty input as no filter", () => {
    expect(parseRuleFilter("  ")).toEqual([]);
  });
});

describe("selectRules", () => {
  const suppressions = parseSuppressions(FILE, "test");
  const rules = (filter: readonly string[]) =>
    selectRules(suppressions, filter).map((entry) => entry.rule);

  it("keeps every rule with no filter", () => {
    expect(rules([])).toHaveLength(3);
  });

  it("keeps a plugin's rules for a prefix that ends in a slash", () => {
    expect(rules(["agent-comments/"])).toEqual([
      "agent-comments/no-comments",
      "agent-comments/no-trailing-comments",
    ]);
  });

  it("keeps a rule by its exact id", () => {
    expect(rules(["no-console", "agent-comments/no-comments"])).toEqual([
      "agent-comments/no-comments",
      "no-console",
    ]);
  });

  it("does not treat an id without a slash as a prefix", () => {
    expect(rules(["agent-comments", "no-con"])).toEqual([]);
  });
});

describe("totalCount", () => {
  it("adds every count", () => {
    expect(totalCount(parseSuppressions(FILE, "test"))).toBe(6);
  });
});
