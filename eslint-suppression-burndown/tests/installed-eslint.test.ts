import { describe, expect, it } from "vitest";
import { unsupportedVersionMessage } from "../src/installed-eslint.js";

describe("unsupportedVersionMessage", () => {
  it.each(["9.24.0", "9.39.5", "10.0.0", "10.16.0-rc.1"])("accepts ESLint %s", (version) => {
    expect(unsupportedVersionMessage(version)).toBeUndefined();
  });

  it.each(["9.23.1", "8.57.0", "not a version"])("rejects ESLint %s", (version) => {
    expect(unsupportedVersionMessage(version)).toBe(
      `ESLint ${version} is installed. This action needs ESLint 9.24.0 or later, the first version with bulk suppressions.`,
    );
  });
});
