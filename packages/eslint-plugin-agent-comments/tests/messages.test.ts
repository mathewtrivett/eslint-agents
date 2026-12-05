import { describe, expect, it } from "vitest";

import { rules } from "../src/rules/index.js";

const MAX_MESSAGE_LENGTH = 200;

describe("rule messages", () => {
  it.each(Object.entries(rules))(
    `%s tells the reader what to do in under ${MAX_MESSAGE_LENGTH} characters`,
    (_name, rule) => {
      const { comment } = rule.meta.messages;
      expect(comment).toMatch(/^Remove this /);
      expect(comment.length).toBeLessThanOrEqual(MAX_MESSAGE_LENGTH);
    },
  );
});
