import { resolve } from "node:path";

import type { ESLint } from "eslint";

import { hasErrorCode } from "../errors.js";
import { fail, type Result, succeed } from "../result.js";
import type { CreateFileLinter, FileLinter, LintError, LintOptions } from "./file-linter.js";

export type ImportEslint = () => Promise<{ readonly ESLint: typeof ESLint }>;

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

function eslintOptions(projectDir: string, version: string, options: LintOptions): ESLint.Options {
  const { config, suppressionsLocation } = options;
  const suppressions = supportsSuppressions(version)
    ? {
        applySuppressions: true,
        ...(suppressionsLocation === undefined ? {} : { suppressionsLocation }),
      }
    : {};
  return {
    cwd: projectDir,
    errorOnUnmatchedPattern: false,
    warnIgnored: false,
    ...(config === undefined ? {} : { overrideConfigFile: resolve(projectDir, config) }),
    ...suppressions,
  };
}

async function loadEslint(
  importEslint: ImportEslint,
  projectDir: string,
): Promise<Result<typeof ESLint>> {
  try {
    const eslintModule = await importEslint();
    return succeed(eslintModule.ESLint);
  } catch (error) {
    if (hasErrorCode(error, "ERR_MODULE_NOT_FOUND")) {
      return fail(`eslint is not installed in ${projectDir}.`);
    }
    throw error;
  }
}

export const eslintFileLinter =
  (importEslint: ImportEslint): CreateFileLinter =>
  async (projectDir, options) => {
    const loaded = await loadEslint(importEslint, projectDir);
    if (!loaded.ok) return loaded;
    const InstalledEslint = loaded.value;
    const eslint = new InstalledEslint(eslintOptions(projectDir, InstalledEslint.version, options));
    const linter: FileLinter = {
      lint: async (filePaths) => {
        const results = await eslint.lintFiles([...filePaths]);
        return toLintErrors(results);
      },
    };
    return succeed(linter);
  };

export const createEslintFileLinter = eslintFileLinter(() => import("eslint"));
