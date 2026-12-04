import tsParser from "@typescript-eslint/parser";
import { ESLint as ESLint10 } from "eslint";
import { ESLint as ESLint9 } from "eslint-v9";
import { describe, expect, it } from "vitest";

import agentComments from "../src/index.js";

const code = [
  "// A header.",
  "",
  "/** Adds two numbers. */",
  "export function add(a: number, b: number): number {",
  "  // add them",
  "  return a + b; // the sum",
  "}",
  "",
  "/** Not exported. */",
  "function helper(): number {",
  "  return 1;",
  "}",
  "",
  "export interface Shape {",
  "  /** The width. */",
  "  width: number;",
  "}",
  "",
  "export const value = /* @__PURE__ */ helper();",
].join("\n");

const versions = [
  { version: 9, ESLint: ESLint9 },
  { version: 10, ESLint: ESLint10 },
];

const presets = [
  { name: "recommended", config: agentComments.configs.recommended, lines: [1, 5, 6, 9] },
  { name: "strict", config: agentComments.configs.strict, lines: [1, 3, 5, 6, 9, 15] },
];

describe("configs", () => {
  for (const { version, ESLint } of versions) {
    for (const { name, config, lines } of presets) {
      it(`${name} reports the expected comments in ESLint ${version}`, async () => {
        const eslint = new ESLint({
          overrideConfigFile: true,
          overrideConfig: [{ files: ["**/*.ts"], languageOptions: { parser: tsParser } }, config],
        });
        const [result] = await eslint.lintText(code, { filePath: "src/fixture.ts" });
        expect(result?.messages.map((message) => message.line)).toEqual(lines);
      });
    }
  }

  for (const { version, ESLint } of versions) {
    it(`a preset and a plugins entry share one plugin in ESLint ${version}`, async () => {
      const eslint = new ESLint({
        overrideConfigFile: true,
        overrideConfig: [
          { files: ["**/*.ts"], languageOptions: { parser: tsParser } },
          agentComments.configs.recommended,
          { plugins: { "agent-comments": agentComments } },
        ],
      });
      const [result] = await eslint.lintText(code, { filePath: "src/fixture.ts" });
      expect(result?.messages.map((message) => message.line)).toEqual([1, 5, 6, 9]);
    });
  }
});
