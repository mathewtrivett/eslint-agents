import tsParser from "@typescript-eslint/parser";
import { ESLint as ESLint10, type Linter } from "eslint";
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

type ESLintClass = (typeof versions)[number]["ESLint"];

const reportedLines = async (
  ESLint: ESLintClass,
  configs: readonly Linter.Config[],
): Promise<number[] | undefined> => {
  const eslint = new ESLint({
    overrideConfigFile: true,
    overrideConfig: [{ files: ["**/*.ts"], languageOptions: { parser: tsParser } }, ...configs],
  });
  const [result] = await eslint.lintText(code, { filePath: "src/fixture.ts" });
  return result?.messages.map((message) => message.line);
};

describe.each(versions)("configs in ESLint $version", ({ ESLint }) => {
  it.each(presets)("$name reports the expected comments", async ({ config, lines }) => {
    await expect(reportedLines(ESLint, [config])).resolves.toEqual(lines);
  });

  it("a preset and a plugins entry share one plugin", async () => {
    await expect(
      reportedLines(ESLint, [
        agentComments.configs.recommended,
        { plugins: { "agent-comments": agentComments } },
      ]),
    ).resolves.toEqual([1, 5, 6, 9]);
  });
});
