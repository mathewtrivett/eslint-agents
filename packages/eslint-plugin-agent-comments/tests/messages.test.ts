import { describe, expect, it } from "vitest";

import { rules } from "../src/rules/index.js";

const MAX_MESSAGE_LENGTH = 200;

describe("rule messages", () => {
  for (const [name, rule] of Object.entries(rules)) {
    it(`${name} tells the reader what to do in under ${MAX_MESSAGE_LENGTH} characters`, () => {
      const { comment } = rule.meta.messages;
      expect(comment).toMatch(/^Remove this /);
      expect(comment.length).toBeLessThanOrEqual(MAX_MESSAGE_LENGTH);
    });
  }
});
