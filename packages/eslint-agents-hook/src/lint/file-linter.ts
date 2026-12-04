export interface LintError {
  readonly filePath: string;
  readonly line: number;
  readonly ruleId: string | null;
  readonly message: string;
}

export interface FileLinter {
  lint(filePaths: readonly string[]): Promise<readonly LintError[]>;
}

export interface LinterOptions {
  readonly suppressionsLocation?: string;
}

export type CreatedLinter =
  | { readonly created: true; readonly linter: FileLinter }
  | { readonly created: false; readonly reason: string };

export type CreateFileLinter = (
  projectDir: string,
  options: LinterOptions,
) => Promise<CreatedLinter>;
