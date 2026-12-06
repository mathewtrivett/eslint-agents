import { eslintVersions, lintTypeScript, type ReportedMessage } from "eslint-agents-kit/testing";
import agentComments from "eslint-plugin-agent-comments";
import agentTypes from "eslint-plugin-agent-types";
import { describe, expect, it } from "vitest";

import agents from "../src/index.js";

const code = [
  "// A header.",
  "",
  "/** Moves a point. */",
  "export function move(by: { x: number }): number {",
  "  return by.x; // the x",
  "}",
  "",
  "/** Not exported. */",
  "function helper(): number {",
  "  return 1;",
  "}",
  "",
  "export const value = helper();",
].join("\n");

const recommendedReports = [
  { line: 1, ruleId: "agent-comments/no-file-header-comments" },
  { line: 4, ruleId: "agent-types/no-inline-object-types" },
  { line: 5, ruleId: "agent-comments/no-trailing-comments" },
  { line: 8, ruleId: "agent-comments/no-function-comments" },
];

const strictReports = [
  { line: 1, ruleId: "agent-comments/no-comments" },
  { line: 3, ruleId: "agent-comments/no-comments" },
  { line: 4, ruleId: "agent-types/no-inline-object-types" },
  { line: 5, ruleId: "agent-comments/no-comments" },
  { line: 8, ruleId: "agent-comments/no-comments" },
];

const presets = [
  { name: "recommended", configs: agents.recommended, reports: recommendedReports },
  { name: "strict", configs: agents.strict, reports: strictReports },
];

const byLineAndRule = (messages: ReportedMessage[]) =>
  messages.map(({ line, ruleId }) => ({ line, ruleId }));

describe.each(eslintVersions)("presets in ESLint $version", ({ ESLint }) => {
  it.each(presets)(
    "$name reports each rule under its plugin's own ID",
    async ({ configs, reports }) => {
      await expect(
        lintTypeScript(ESLint, configs, code).then(byLineAndRule),
      ).resolves.toStrictEqual(reports);
    },
  );

  it("a preset and the plugins' own entries share one plugin each", async () => {
    await expect(
      lintTypeScript(
        ESLint,
        [
          ...agents.recommended,
          { plugins: { "agent-comments": agentComments, "agent-types": agentTypes } },
        ],
        code,
      ).then(byLineAndRule),
    ).resolves.toStrictEqual(recommendedReports);
  });
});
