import agentComments from "eslint-plugin-agent-comments";
import { describe, expect, it } from "vitest";

import { CATEGORIES, RULE_OUTSIDE_TARGETS } from "../src/categories.js";

const TARGET_RULES = [
  "no-class-comments",
  "no-class-member-comments",
  "no-enum-comments",
  "no-enum-member-comments",
  "no-file-header-comments",
  "no-function-comments",
  "no-namespace-comments",
  "no-statement-comments",
  "no-trailing-comments",
  "no-type-comments",
  "no-type-member-comments",
  "no-variable-comments",
];

describe("CATEGORIES", () => {
  it("has one category for each of the plugin's rules but the one outside the targets", () => {
    expect(Object.keys(agentComments.rules).toSorted()).toEqual(
      [...TARGET_RULES, RULE_OUTSIDE_TARGETS].toSorted(),
    );
    expect(CATEGORIES.map((category) => category.ruleId)).toEqual(
      TARGET_RULES.map((rule) => `agent-comments/${rule}`),
    );
  });

  it("names each category after its rule's target", () => {
    expect(CATEGORIES.map((category) => category.name)).toEqual([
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
