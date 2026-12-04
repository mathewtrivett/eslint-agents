import { describe, expect, it } from "vitest";
import { parseRenames } from "../src/source-history.js";

describe("parseRenames", () => {
  it("maps each renamed path to its new path", () => {
    const output = [
      "M",
      "src/a.js",
      "R100",
      "src/old.js",
      "src/new.js",
      "D",
      "src/gone.js",
      "",
    ].join("\0");
    expect(parseRenames(output)).toEqual(new Map([["src/old.js", "src/new.js"]]));
  });

  it("skips copies, which keep the original file", () => {
    const output = ["C75", "src/a.js", "src/b.js", "R090", "x.js", "y.js", ""].join("\0");
    expect(parseRenames(output)).toEqual(new Map([["x.js", "y.js"]]));
  });

  it("reads no output as no renames", () => {
    expect(parseRenames("")).toEqual(new Map());
  });
});
