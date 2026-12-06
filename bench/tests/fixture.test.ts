import { join } from "node:path";

import { TSESLint } from "@typescript-eslint/utils";
import { describe, expect, it } from "vitest";

import { CATEGORIES, PLUGIN_NAMESPACE } from "../src/categories.js";

const FIXTURE = join(import.meta.dirname, "..", "fixtures", "shop");
const HOOK_CONFIG = join(import.meta.dirname, "..", "with-hook", "agent-lint.config.js");
const SOURCE_FILE = join(FIXTURE, "src", "cart.ts");
const TEST_FILE = join(FIXTURE, "tests", "cart.test.ts");

const ruleIdsFor = async (eslint: TSESLint.ESLint, filePath: string): Promise<string[]> => {
  const config = await eslint.calculateConfigForFile(filePath);
  return Object.keys(config.rules ?? {});
};

const commentRules = (ruleIds: readonly string[]): string[] =>
  ruleIds.filter((rule) => rule.startsWith(`${PLUGIN_NAMESPACE}/`));

describe("the shop fixture", () => {
  it("passes its own lint config", async () => {
    const eslint = new TSESLint.ESLint({ cwd: FIXTURE });
    const results = await eslint.lintFiles(["."]);
    const problems = results.flatMap((result) =>
      result.messages.map((message) => `${result.filePath}:${message.line} ${message.message}`),
    );
    expect(results.length).toBeGreaterThan(0);
    expect(problems).toStrictEqual([]);
  });

  it("turns on no comment rules in its own config", async () => {
    const eslint = new TSESLint.ESLint({ cwd: FIXTURE });
    const ruleIds = await ruleIdsFor(eslint, SOURCE_FILE);
    expect(ruleIds).toContain("no-var");
    expect(commentRules(ruleIds)).toStrictEqual([]);
  });
});

describe("the hook's config", () => {
  const eslint = new TSESLint.ESLint({ cwd: FIXTURE, overrideConfigFile: HOOK_CONFIG });

  it("turns on target rules for source files", async () => {
    const ruleIds = commentRules(await ruleIdsFor(eslint, SOURCE_FILE));
    expect(ruleIds.length).toBeGreaterThan(0);
    expect(CATEGORIES.map((category) => category.ruleId)).toStrictEqual(
      expect.arrayContaining(ruleIds),
    );
  });

  it("bans every comment in tests", async () => {
    const ruleIds = await ruleIdsFor(eslint, TEST_FILE);
    expect(ruleIds).toContain(`${PLUGIN_NAMESPACE}/no-comments`);
  });
});
