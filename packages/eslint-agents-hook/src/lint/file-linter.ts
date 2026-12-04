export interface LintError {
  readonly filePath: string;
  readonly line: number;
  readonly ruleId: string | null;
  readonly message: string;
}

export interface FileLinter {
  lintableFiles(filePaths: readonly string[]): Promise<readonly string[]>;
  lint(filePaths: readonly string[]): Promise<readonly LintError[]>;
}

export type CreateFileLinter = (projectDir: string) => Promise<FileLinter>;
