import { ESLint } from "eslint";

import type { CreateFileLinter, FileLinter, LintError } from "./file-linter.js";

const errorSeverity = 2;

const firstVersionWithSuppressions = { major: 10, minor: 1 } as const;

export function supportsSuppressions(version: string): boolean {
  const [major = 0, minor = 0] = version.split(".").map(Number);
  if (major !== firstVersionWithSuppressions.major) {
    return major > firstVersionWithSuppressions.major;
  }
  return minor >= firstVersionWithSuppressions.minor;
}

const toLintErrors = (results: readonly ESLint.LintResult[]): readonly LintError[] =>
  results.flatMap((result) =>
    result.messages
      .filter((message) => message.severity === errorSeverity)
      .map((message) => ({
        filePath: result.filePath,
        line: message.line,
        ruleId: message.ruleId,
        message: message.message,
      })),
  );

export const createEslintFileLinter: CreateFileLinter = async (cwd) => {
  const suppressionOptions = supportsSuppressions(ESLint.version)
    ? { applySuppressions: true }
    : {};
  const eslint = new ESLint({
    cwd,
    errorOnUnmatchedPattern: false,
    warnIgnored: false,
    ...suppressionOptions,
  });
  const linter: FileLinter = {
    isIgnored: (filePath) => eslint.isPathIgnored(filePath),
    lint: async (filePaths) => {
      const results = await eslint.lintFiles([...filePaths]);
      return toLintErrors(results);
    },
  };
  return linter;
};
