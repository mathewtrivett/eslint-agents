import { describe, expect, it } from "vitest";

import { supportsSuppressions } from "../src/lint/eslint-file-linter.js";

describe("supportsSuppressions", () => {
  it.each([
    ["9.39.1", false],
    ["10.0.3", false],
    ["10.1.0", true],
    ["10.16.0", true],
    ["11.0.0", true],
  ])("ESLint %s: %s", (version, expected) => {
    expect(supportsSuppressions(version)).toBe(expected);
  });
});
