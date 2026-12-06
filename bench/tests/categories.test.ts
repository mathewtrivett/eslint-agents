import agentComments from "eslint-plugin-agent-comments";
import { describe, expect, it } from "vitest";

import { CATEGORIES, targetOf } from "../src/categories.js";

describe("CATEGORIES", () => {
  it("has one category for each rule that names a target, counted with that rule", () => {
    const targetRules = Object.entries(agentComments.rules ?? {}).filter(
      ([, rule]) => targetOf(rule) !== undefined,
    );
    expect(CATEGORIES).toStrictEqual(
      targetRules.map(([ruleName, rule]) => ({
        name: targetOf(rule),
        ruleId: `agent-comments/${ruleName}`,
      })),
    );
  });

  it("covers the current targets, and leaves out no-comments", () => {
    expect(CATEGORIES.map((category) => category.name)).toStrictEqual([
      "class",
      "class-member",
      "enum",
      "enum-member",
      "file-header",
      "function",
      "namespace",
      "statement",
      "trailing",
      "type",
      "type-member",
      "variable",
    ]);
  });
});
