import { describe, expect, it } from "vitest";
import { inScope, parseSuppressions, SCOPES, totalCount } from "../src/suppressions.js";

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

describe("inScope", () => {
  const suppressions = parseSuppressions(FILE, "test");

  it("keeps agent-comments rules for the agent-comments scope", () => {
    expect(inScope(suppressions, SCOPES.agentComments).map((entry) => entry.rule)).toEqual([
      "agent-comments/no-comments",
      "agent-comments/no-trailing-comments",
    ]);
  });

  it("keeps every rule for the all scope", () => {
    expect(inScope(suppressions, SCOPES.all)).toHaveLength(3);
  });
});

describe("totalCount", () => {
  it("adds every count", () => {
    expect(totalCount(parseSuppressions(FILE, "test"))).toBe(6);
  });
});
