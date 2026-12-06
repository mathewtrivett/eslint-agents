import tsParser from "@typescript-eslint/parser";
import { ESLint as ESLint10, type Linter } from "eslint";
import { ESLint as ESLint9 } from "eslint-v9";

export const eslintVersions = [
  { version: 9, ESLint: ESLint9 },
  { version: 10, ESLint: ESLint10 },
];

export type ESLintClass = (typeof eslintVersions)[number]["ESLint"];

export interface ReportedMessage {
  line: number;
  ruleId: string | null;
  message: string;
}

const FIXTURE_PATH = "src/fixture.ts";

export async function lintTypeScript(
  ESLint: ESLintClass,
  configs: readonly Linter.Config[],
  code: string,
): Promise<ReportedMessage[]> {
  const eslint = new ESLint({
    overrideConfigFile: true,
    overrideConfig: [{ files: ["**/*.ts"], languageOptions: { parser: tsParser } }, ...configs],
  });
  const results = await eslint.lintText(code, { filePath: FIXTURE_PATH });
  return results.flatMap((result) =>
    result.messages.map(({ line, ruleId, message }) => ({ line, ruleId, message })),
  );
}
