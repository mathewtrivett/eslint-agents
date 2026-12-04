import { join } from "node:path";

import { TSESLint } from "@typescript-eslint/utils";
import { describe, expect, it } from "vitest";

import { PLUGIN_NAMESPACE } from "../src/categories.js";

const FIXTURE = join(import.meta.dirname, "..", "fixtures", "shop");

describe("the shop fixture", () => {
  it("passes its own lint config", async () => {
    const eslint = new TSESLint.ESLint({ cwd: FIXTURE });
    const results = await eslint.lintFiles(["."]);
    const problems = results.flatMap((result) =>
      result.messages.map((message) => `${result.filePath}:${message.line} ${message.message}`),
    );
    expect(results.length).toBeGreaterThan(0);
    expect(problems).toEqual([]);
  });

  it("turns on no comment rules, so a run without the hook gets no feedback on comments", async () => {
    const eslint = new TSESLint.ESLint({ cwd: FIXTURE });
    const config = await eslint.calculateConfigForFile(join(FIXTURE, "src", "cart.ts"));
    const ruleIds = Object.keys(config.rules ?? {});
    expect(ruleIds).toContain("no-var");
    expect(ruleIds.filter((rule) => rule.startsWith(`${PLUGIN_NAMESPACE}/`))).toEqual([]);
  });
});
