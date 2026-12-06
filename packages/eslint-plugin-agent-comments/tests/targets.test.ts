import { describe, expect, it } from "vitest";

import { Targets } from "../src/classification.js";
import { rules } from "../src/rules/index.js";

describe("each rule's target", () => {
  it("is in the docs of every rule but no-comments, one target per rule", () => {
    const targets = Object.entries(rules).flatMap(([name, rule]) =>
      rule.meta.docs?.target === undefined ? [name] : [rule.meta.docs.target],
    );
    expect(targets.toSorted()).toStrictEqual([...Object.values(Targets), "no-comments"].toSorted());
  });
});
