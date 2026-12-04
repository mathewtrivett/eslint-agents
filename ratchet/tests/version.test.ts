import { describe, expect, it } from "vitest";
import { unsupportedVersionMessage } from "../src/installed-eslint.js";
import { isAtLeast, parseVersion } from "../src/version.js";

describe("parseVersion", () => {
  it.each([
    ["9.24.0", { major: 9, minor: 24, patch: 0 }],
    ["v10.16.0", { major: 10, minor: 16, patch: 0 }],
    ["10.0.0-rc.1", { major: 10, minor: 0, patch: 0 }],
  ])("reads %s", (text, version) => {
    expect(parseVersion(text)).toEqual(version);
  });

  it("returns undefined for text that is not a version", () => {
    expect(parseVersion("latest")).toBeUndefined();
  });
});

describe("isAtLeast", () => {
  const minimum = { major: 9, minor: 24, patch: 0 };

  it.each([
    [{ major: 9, minor: 24, patch: 0 }, true],
    [{ major: 9, minor: 39, patch: 5 }, true],
    [{ major: 10, minor: 0, patch: 0 }, true],
    [{ major: 9, minor: 23, patch: 9 }, false],
    [{ major: 8, minor: 57, patch: 1 }, false],
  ])("compares %o", (version, expected) => {
    expect(isAtLeast(version, minimum)).toBe(expected);
  });
});

describe("unsupportedVersionMessage", () => {
  it("accepts ESLint 9.24.0 and later", () => {
    expect(unsupportedVersionMessage("9.24.0")).toBeUndefined();
    expect(unsupportedVersionMessage("10.16.0")).toBeUndefined();
  });

  it("names the installed and the required version below 9.24.0", () => {
    expect(unsupportedVersionMessage("9.23.0")).toBe(
      "ESLint 9.23.0 is installed. This action needs ESLint 9.24.0 or later, the first version with bulk suppressions.",
    );
  });
});
