import { describe, expect, it } from "vitest";
import { commentCharactersRemoved, estimateTokens } from "../src/tokens.js";

describe("estimateTokens", () => {
  it.each([
    [0, 0],
    [4, 1],
    [10, 3],
    [400, 100],
  ])("estimates %i characters as %i tokens", (characters, tokens) => {
    expect(estimateTokens(characters)).toBe(tokens);
  });
});

describe("commentCharactersRemoved", () => {
  it("counts the comment characters the head no longer has", () => {
    expect(commentCharactersRemoved({ base: "// abc\n// de\nx();", head: "// abc\nx();" })).toBe(5);
  });

  it("counts every comment of a deleted file", () => {
    expect(commentCharactersRemoved({ base: "// abc\nx();", head: undefined })).toBe(6);
  });

  it("never goes below zero", () => {
    expect(commentCharactersRemoved({ base: "x();", head: "// more\nx();" })).toBe(0);
  });
});
