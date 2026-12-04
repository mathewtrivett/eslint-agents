import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ACTION_ID } from "./action-id.js";
import { runCommand } from "./command.js";
import type { InstalledEslint } from "./installed-eslint.js";

export const ESLINT_EXIT_CODES = { clean: 0, violations: 1, failure: 2 } as const;

export interface PruneResult {
  exitCode: number;
  output: string;
  prunedText: string;
}

export interface SuppressionLinter {
  readonly version: string;
  lintAndPrune(suppressionsText: string): PruneResult;
}

export const createEslintCli = (eslint: InstalledEslint, cwd: string): SuppressionLinter => ({
  version: eslint.version,
  lintAndPrune(suppressionsText) {
    const directory = mkdtempSync(join(tmpdir(), `${ACTION_ID}-`));
    try {
      const copy = join(directory, "eslint-suppressions.json");
      writeFileSync(copy, suppressionsText);
      const result = runCommand(
        process.execPath,
        [eslint.binPath, "--prune-suppressions", "--suppressions-location", copy, "."],
        cwd,
      );
      return {
        exitCode: result.exitCode,
        output: `${result.stdout}${result.stderr}`.trimEnd(),
        prunedText: readFileSync(copy, "utf8"),
      };
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  },
});
