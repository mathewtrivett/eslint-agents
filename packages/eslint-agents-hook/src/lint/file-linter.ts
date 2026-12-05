import type { Result } from "../result.js";

export interface LintError {
  readonly filePath: string;
  readonly line: number;
  readonly ruleId: string | null;
  readonly message: string;
}

export interface FileLinter {
  lint(filePaths: readonly string[]): Promise<readonly LintError[]>;
}

export interface LintOptions {
  readonly config?: string;
  readonly suppressionsLocation?: string;
}

export type CreateFileLinter = (
  projectDir: string,
  options: LintOptions,
) => Promise<Result<FileLinter>>;
