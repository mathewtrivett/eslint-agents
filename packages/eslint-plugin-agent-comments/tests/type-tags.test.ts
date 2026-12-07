import { Linter } from "eslint";
import * as typescriptParser from "@typescript-eslint/parser";
import { describe, expect, it } from "vitest";

import agentComments from "../src/index.js";

interface LintOptions {
  filename?: string;
  typeTags?: string[];
  rule?: string;
}

const reportedLines = (
  code: string,
  { filename = "file.js", typeTags, rule = "no-comments" }: LintOptions = {},
): number[] =>
  new Linter()
    .verify(
      code,
      [
        {
          files: ["**/*.{js,mjs,cjs,jsx,ts}"],
          languageOptions: filename.endsWith(".ts") ? { parser: typescriptParser } : {},
          plugins: { "agent-comments": agentComments },
          settings: typeTags === undefined ? {} : { "agent-comments": { typeTags } },
          rules: { [`agent-comments/${rule}`]: "error" },
        },
      ],
      { filename },
    )
    .map(({ line }) => line);

const lines = (...source: string[]): string => source.join("\n");

describe("JSDoc type tags in JavaScript files", () => {
  it.each([
    ["@type", lines("/** @type {Map<string, number>} */", "const cache = new Map();")],
    ["@typedef", lines("/** @typedef {{ id: string }} Item */", "export {};")],
    [
      "@typedef without a type",
      lines("/**", " * @typedef Item", " * @property {string} id", " */"),
    ],
    ["@callback", lines("/**", " * @callback Visit", " */", "export {};")],
    ["@import", lines('/** @import { Linter } from "eslint" */', "export {};")],
    ["@template", lines("/** @template T */", "class Box {}", "export { Box };")],
    ["@satisfies", lines("/** @satisfies {Record<string, number>} */", "const limits = { a: 1 };")],
    [
      "@param and @returns",
      lines(
        "/**",
        " * @param {number} a",
        " * @returns {number}",
        " */",
        "function double(a) { return a * 2; }",
      ),
    ],
    [
      "a description before the tags",
      lines(
        "/**",
        " * Doubles a number.",
        " * @param {number} a",
        " */",
        "function double(a) { return a * 2; }",
      ),
    ],
    [
      "an inline cast",
      'const el = /** @type {HTMLInputElement} */ (document.getElementById("x"));',
    ],
    [
      "a statement in a body",
      lines(
        "function make() {",
        "  /** @type {string[]} */",
        "  const list = [];",
        "  return list;",
        "}",
      ),
    ],
  ])("does not report %s", (_name, code) => {
    expect(reportedLines(code)).toStrictEqual([]);
  });

  it.each(["file.mjs", "file.cjs", "file.jsx"])("applies to %s", (filename) => {
    expect(reportedLines("/** @type {number} */\nconst a = 1;", { filename })).toStrictEqual([]);
  });

  it("exempts the comment from target rules too", () => {
    const code = lines("/** @type {number} */", "const limit = 3;");
    expect(reportedLines(code, { rule: "no-variable-comments" })).toStrictEqual([]);
  });

  it("reports @param and @returns without a type", () => {
    const code = lines(
      "/**",
      " * @param a - the number",
      " * @returns twice a",
      " */",
      "function double(a) { return a * 2; }",
    );
    expect(reportedLines(code)).toStrictEqual([1]);
  });

  it("reports prose that only mentions a tag mid-line", () => {
    expect(reportedLines("/** Set @type {number} here. */\nconst a = 1;")).toStrictEqual([1]);
  });

  it("reports line and block comments with type tags", () => {
    const code = lines("// @type {number}", "const a = 1;", "/* @type {number} */", "const b = 2;");
    expect(reportedLines(code)).toStrictEqual([1, 3]);
  });

  it("reports JSDoc with no type tags", () => {
    expect(reportedLines("/** @see other */\nconst a = 1;")).toStrictEqual([1]);
  });

  it("reports type tags in TypeScript files", () => {
    const code = lines("/** @type {number} */", "const a = 1;");
    expect(reportedLines(code, { filename: "file.ts" })).toStrictEqual([1]);
  });

  it("reports every type tag when typeTags is empty", () => {
    const code = lines("/** @type {number} */", "const a = 1;");
    expect(reportedLines(code, { typeTags: [] })).toStrictEqual([1]);
  });

  it("replaces the built-in list with typeTags", () => {
    const code = lines(
      "/** @type {number} */",
      "const a = 1;",
      "/** @param {number} b */",
      "function f(b) {}",
    );
    expect(reportedLines(code, { typeTags: ["type"] })).toStrictEqual([3]);
  });
});
