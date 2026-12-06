import tsParser from "@typescript-eslint/parser";
import { ESLint, type Linter } from "eslint";
import { describe, expect, it } from "vitest";

import agentComments from "../src/index.js";

const SMALL = 2000;
const LARGE = 4 * SMALL;
const QUADRATIC_GROWTH = (LARGE / SMALL) ** 2;
const LINEAR_GROWTH = LARGE / SMALL;
const ALLOWED_GROWTH = (QUADRATIC_GROWTH + LINEAR_GROWTH) / 2;

const documentedDeclarations = (count: number): string =>
  Array.from({ length: count }, (_, index) => `/** Value ${index}. */\nconst v${index} = ${index};`)
    .concat(["export const all = [];"])
    .join("\n");

const commentBlock = (count: number): string =>
  [
    "export function run(): number {",
    ...Array.from({ length: count }, (_, index) => `  // const x${index} = ${index};`),
    "  return 1;",
    "}",
  ].join("\n");

const shapes = [
  { shape: "documented declarations", code: documentedDeclarations },
  { shape: "a block of line comments", code: commentBlock },
];

const presets = [
  { preset: "recommended", config: agentComments.configs.recommended },
  { preset: "strict", config: agentComments.configs.strict },
];

const ruleTime = async (config: Linter.Config, code: string): Promise<number> => {
  const eslint = new ESLint({
    overrideConfigFile: true,
    overrideConfig: [{ files: ["**/*.ts"], languageOptions: { parser: tsParser } }, config],
    stats: true,
  });
  const results = await eslint.lintText(code, { filePath: "src/fixture.ts" });
  return results
    .flatMap((result) => result.stats?.times.passes ?? [])
    .flatMap((pass) => Object.values(pass.rules ?? {}))
    .reduce((total, rule) => total + rule.total, 0);
};

const RUNS = 3;
const TIMEOUT_MS = 30_000;

const fastestRuleTime = async (config: Linter.Config, code: string): Promise<number> => {
  const times: number[] = [];
  for (let run = 0; run < RUNS; run++) times.push(await ruleTime(config, code));
  return Math.min(...times);
};

describe.each(presets)("$preset", ({ config }) => {
  it.each(shapes)(
    "lints $shape in time linear in the comments",
    async ({ code }) => {
      const small = await fastestRuleTime(config, code(SMALL));
      const large = await fastestRuleTime(config, code(LARGE));
      expect(large / small).toBeLessThan(ALLOWED_GROWTH);
    },
    TIMEOUT_MS,
  );
});
