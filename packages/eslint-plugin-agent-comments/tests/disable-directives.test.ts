import tsParser from "@typescript-eslint/parser";
import { ESLint as ESLint10, type Linter } from "eslint";
import { ESLint as ESLint9 } from "eslint-v9";
import { describe, expect, it } from "vitest";

import agentComments from "../src/index.js";

const allTargetRules: Linter.RulesRecord = {
  "agent-comments/no-statement-comments": "error",
  "agent-comments/no-trailing-comments": "error",
  "agent-comments/no-file-header-comments": "error",
  "agent-comments/no-function-comments": "error",
};

const versions = [
  { version: 9, ESLint: ESLint9 },
  { version: 10, ESLint: ESLint10 },
];

interface Reported {
  line: number;
  ruleId: string | null;
  message: string;
}

const linterFor =
  (ESLint: typeof ESLint10 | typeof ESLint9) =>
  async (code: string, rules: Linter.RulesRecord = allTargetRules): Promise<Reported[]> => {
    const eslint = new ESLint({
      overrideConfigFile: true,
      overrideConfig: [
        {
          files: ["**/*.ts"],
          languageOptions: { parser: tsParser },
          linterOptions: { reportUnusedDisableDirectives: "error" },
          plugins: { "agent-comments": agentComments },
          rules,
        },
      ],
    });
    const results = await eslint.lintText(code, { filePath: "src/fixture.ts" });
    return results.flatMap((result) =>
      result.messages.map(({ line, ruleId, message }) => ({ line, ruleId, message })),
    );
  };

const reported = (messages: Reported[]) => messages.map(({ line, ruleId }) => ({ line, ruleId }));

describe.each(versions)(
  "eslint-disable directives on comment rules in ESLint $version",
  ({ ESLint }) => {
    const lint = linterFor(ESLint);

    it("eslint-disable-next-line turns off the rule for the comment below it", async () => {
      const code = [
        "export function total(): number {",
        "  // eslint-disable-next-line agent-comments/no-statement-comments",
        "  // kept on purpose",
        "  return 1;",
        "}",
      ].join("\n");
      const messages = await lint(code);
      expect(reported(messages)).toEqual([]);
    });

    it("eslint-disable-next-line covers only the next line", async () => {
      const code = [
        "export function total(): number {",
        "  // eslint-disable-next-line agent-comments/no-statement-comments",
        "  // kept on purpose",
        "  // still reported",
        "  return 1;",
        "}",
      ].join("\n");
      const messages = await lint(code);
      expect(reported(messages)).toEqual([
        { line: 4, ruleId: "agent-comments/no-statement-comments" },
      ]);
    });

    it("eslint-disable-line turns off the rule for a trailing comment on the same line", async () => {
      const code =
        "export const limit = 3; /* eslint-disable-line agent-comments/no-trailing-comments */ // why";
      const messages = await lint(code);
      expect(reported(messages)).toEqual([]);
    });

    it("an eslint-disable and eslint-enable pair turns off the rule between them", async () => {
      const code = [
        "/* eslint-disable agent-comments/no-statement-comments */",
        "export function total(): number {",
        "  // kept on purpose",
        "  return 1;",
        "}",
        "/* eslint-enable agent-comments/no-statement-comments */",
        "export function other(): number {",
        "  // reported again",
        "  return 2;",
        "}",
      ].join("\n");
      const messages = await lint(code);
      expect(reported(messages)).toEqual([
        { line: 8, ruleId: "agent-comments/no-statement-comments" },
      ]);
    });

    it("a description after -- leaves the directive working", async () => {
      const code = [
        "export function total(): number {",
        "  // eslint-disable-next-line agent-comments/no-statement-comments -- generated code",
        "  // kept on purpose",
        "  return 1;",
        "}",
      ].join("\n");
      const messages = await lint(code);
      expect(reported(messages)).toEqual([]);
    });

    it("disabling one rule leaves the other rules reporting", async () => {
      const code = [
        "export function total(): number {",
        "  // eslint-disable-next-line agent-comments/no-trailing-comments",
        "  // still a statement comment",
        "  return 1;",
        "}",
      ].join("\n");
      const messages = await lint(code);
      expect(reported(messages)).toEqual([
        { line: 2, ruleId: null },
        { line: 3, ruleId: "agent-comments/no-statement-comments" },
      ]);
      expect(messages[0]?.message).toMatch(/Unused eslint-disable directive/);
    });

    it("a directive with nothing to disable is reported as unused", async () => {
      const code = [
        "export function total(): number {",
        "  // eslint-disable-next-line agent-comments/no-statement-comments",
        "  return 1;",
        "}",
      ].join("\n");
      const messages = await lint(code);
      expect(reported(messages)).toEqual([{ line: 2, ruleId: null }]);
      expect(messages[0]?.message).toMatch(/Unused eslint-disable directive/);
    });

    it("the directives themselves are never reported as comments", async () => {
      const code = [
        "/* eslint-disable agent-comments/no-function-comments */",
        "// kept on purpose",
        "function helper(): number {",
        "  return 1;",
        "}",
        "/* eslint-enable agent-comments/no-function-comments */",
        "export const value = helper();",
      ].join("\n");
      const messages = await lint(code);
      expect(reported(messages)).toEqual([]);
    });

    it("no-comments can be turned off for one comment like any other rule", async () => {
      const code = [
        "// eslint-disable-next-line agent-comments/no-comments",
        "// kept on purpose",
        "export const value = 1;",
        "// reported",
      ].join("\n");
      const messages = await lint(code, { "agent-comments/no-comments": "error" });
      expect(reported(messages)).toEqual([{ line: 4, ruleId: "agent-comments/no-comments" }]);
    });
  },
);
