import { readFile } from "node:fs/promises";

import * as typescriptParser from "@typescript-eslint/parser";
import { TSESLint } from "@typescript-eslint/utils";
import agentComments from "eslint-plugin-agent-comments";

import { CATEGORIES, PLUGIN_NAMESPACE, type Category } from "./categories.js";
import { categoriseComments, tallyComments, type Tallies } from "./tally.js";

export interface CountOptions {
  files: readonly string[];
  ignores: readonly string[];
  categories: readonly Category[];
}

export const DEFAULT_COUNT_OPTIONS: CountOptions = {
  files: ["**/*.{js,jsx,mjs,cjs,ts,tsx,mts,cts}"],
  ignores: ["**/dist/", "**/coverage/"],
  categories: CATEGORIES,
};

export interface UnparsedFile {
  filePath: string;
  message: string;
}

export interface DirectoryCount {
  tallies: Tallies;
  unparsed: readonly UnparsedFile[];
}

const lintConfig = (options: CountOptions): TSESLint.FlatConfig.ConfigArray => [
  { ignores: [...options.ignores] },
  {
    files: [...options.files],
    languageOptions: { parser: typescriptParser },
    plugins: { [PLUGIN_NAMESPACE]: agentComments },
    rules: Object.fromEntries(options.categories.map((category) => [category.ruleId, "error"])),
  },
];

const isParsed = (result: TSESLint.ESLint.LintResult): boolean =>
  !result.messages.some((message) => message.fatal === true);

const hasReports = (result: TSESLint.ESLint.LintResult): boolean => result.messages.length > 0;

const sourceOf = async (result: TSESLint.ESLint.LintResult): Promise<string> =>
  result.source ?? readFile(result.filePath, "utf8");

export async function countComments(
  directory: string,
  options: CountOptions = DEFAULT_COUNT_OPTIONS,
): Promise<DirectoryCount> {
  const eslint = new TSESLint.ESLint({
    cwd: directory,
    overrideConfigFile: true,
    overrideConfig: lintConfig(options),
    allowInlineConfig: false,
    errorOnUnmatchedPattern: false,
  });
  const results = await eslint.lintFiles(["."]);
  const unparsed = results.flatMap((result) =>
    result.messages
      .filter((message) => message.fatal === true)
      .map((message) => ({ filePath: result.filePath, message: message.message })),
  );
  const commentsPerFile = await Promise.all(
    results
      .filter((result) => isParsed(result) && hasReports(result))
      .map(async (result) => {
        const source = await sourceOf(result);
        return categoriseComments(source, result.messages, options.categories);
      }),
  );
  return { tallies: tallyComments(commentsPerFile.flat(), options.categories), unparsed };
}
