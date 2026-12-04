export interface LintError {
  readonly filePath: string;
  readonly line: number;
  readonly ruleId: string | null;
  readonly message: string;
}

export interface FileLinter {
  isIgnored(filePath: string): Promise<boolean>;
  lint(filePaths: readonly string[]): Promise<readonly LintError[]>;
}

export type CreateFileLinter = (cwd: string) => Promise<FileLinter>;
