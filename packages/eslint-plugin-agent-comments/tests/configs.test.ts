import type { Linter } from "eslint";
import { eslintVersions, lintTypeScript, type ESLintClass } from "eslint-agents-kit/testing";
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

const presets = [
  { name: "recommended", config: agentComments.configs.recommended, lines: [1, 5, 6, 9] },
  { name: "strict", config: agentComments.configs.strict, lines: [1, 3, 5, 6, 9, 15] },
];

const reportedLines = async (
  ESLint: ESLintClass,
  configs: readonly Linter.Config[],
): Promise<number[]> => {
  const messages = await lintTypeScript(ESLint, configs, code);
  return messages.map(({ line }) => line);
};

describe.each(eslintVersions)("configs in ESLint $version", ({ ESLint }) => {
  it.each(presets)("$name reports the expected comments", async ({ config, lines }) => {
    await expect(reportedLines(ESLint, [config])).resolves.toStrictEqual(lines);
  });

  it("a preset and a plugins entry share one plugin", async () => {
    await expect(
      reportedLines(ESLint, [
        agentComments.configs.recommended,
        { plugins: { "agent-comments": agentComments } },
      ]),
    ).resolves.toStrictEqual([1, 5, 6, 9]);
  });
});
