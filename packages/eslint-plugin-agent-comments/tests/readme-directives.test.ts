import { readFileSync } from "node:fs";

import { AST_TOKEN_TYPES, type TSESTree } from "@typescript-eslint/utils";
import { describe, expect, it } from "vitest";

import { directiveText, isDirective } from "../src/directives.js";
import { readSettings } from "../src/settings.js";

const readme = readFileSync(new URL("../README.md", import.meta.url), "utf8");
const section = readme.slice(readme.indexOf("### Built-in directives"));
const table = section.slice(0, section.indexOf("\n## "));

const examples = table
  .split("\n")
  .filter((line) => line.startsWith("|"))
  .flatMap((line) => [...line.matchAll(/`([^`]+)`/g)].map((match) => match[1] ?? ""))
  .filter((example) => example.startsWith("//") || example.startsWith("/*"));

const position = { line: 1, column: 0 };
const loc = { start: position, end: position };
const range: [number, number] = [0, 0];

const commentOf = (example: string): TSESTree.Comment =>
  example.startsWith("//")
    ? { type: AST_TOKEN_TYPES.Line, value: example.slice(2), loc, range }
    : { type: AST_TOKEN_TYPES.Block, value: example.slice(2, -2), loc, range };

const { directives } = readSettings({});

describe("the README's built-in directives", () => {
  it("lists examples", () => {
    expect(examples.length).toBeGreaterThan(30);
  });

  it.each(examples)("%s is a directive", (example) => {
    expect(isDirective(commentOf(example), directives)).toBe(true);
  });

  it.each(directives.map((pattern) => [pattern.source, pattern] as const))(
    "has an example for %s",
    (_source, pattern) => {
      expect(examples.some((example) => pattern.test(directiveText(commentOf(example))))).toBe(
        true,
      );
    },
  );
});
