import type { ESLint } from "eslint";

import type { CreatedLinter, CreateFileLinter, LinterOptions, LintError } from "./file-linter.js";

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

const isModuleNotFound = (error: unknown): boolean =>
  error instanceof Error && "code" in error && error.code === "ERR_MODULE_NOT_FOUND";

const suppressionOptions = (version: string, options: LinterOptions): ESLint.Options => {
  if (!supportsSuppressions(version)) return {};
  return options.suppressionsLocation === undefined
    ? { applySuppressions: true }
    : { applySuppressions: true, suppressionsLocation: options.suppressionsLocation };
};

type LoadedEslint =
  | { readonly loaded: true; readonly ESLint: typeof ESLint }
  | { readonly loaded: false; readonly reason: string };

async function loadEslint(importEslint: ImportEslint, projectDir: string): Promise<LoadedEslint> {
  try {
    const eslintModule = await importEslint();
    return { loaded: true, ESLint: eslintModule.ESLint };
  } catch (error) {
    if (isModuleNotFound(error)) {
      return { loaded: false, reason: `eslint is not installed in ${projectDir}.` };
    }
    throw error;
  }
}

export const eslintFileLinter =
  (importEslint: ImportEslint): CreateFileLinter =>
  async (projectDir, options): Promise<CreatedLinter> => {
    const loaded = await loadEslint(importEslint, projectDir);
    if (!loaded.loaded) return { created: false, reason: loaded.reason };
    const InstalledEslint = loaded.ESLint;
    const eslint = new InstalledEslint({
      cwd: projectDir,
      errorOnUnmatchedPattern: false,
      warnIgnored: false,
      ...suppressionOptions(InstalledEslint.version, options),
    });
    return {
      created: true,
      linter: {
        lint: async (filePaths) => {
          const results = await eslint.lintFiles([...filePaths]);
          return toLintErrors(results);
        },
      },
    };
  };

export const createEslintFileLinter = eslintFileLinter(() => import("eslint"));
