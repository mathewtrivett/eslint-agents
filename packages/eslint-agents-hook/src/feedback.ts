import { relative } from "node:path";

import type { ReportedRules } from "./hook-options.js";
import type { LintError } from "./lint/file-linter.js";

const unnamedRule = "eslint";

export function isReported(error: LintError, reportedRules: ReportedRules): boolean {
  if (reportedRules.scope === "all") return true;
  const { ruleOrNamespace } = reportedRules;
  return (
    error.ruleId === ruleOrNamespace || (error.ruleId?.startsWith(`${ruleOrNamespace}/`) ?? false)
  );
}

export function formatFeedback(
  errors: readonly LintError[],
  projectDir: string,
  maxMessages: number,
): string {
  const lines = errors
    .slice(0, maxMessages)
    .map(
      (error) =>
        `${relative(projectDir, error.filePath)}:${error.line} ${error.ruleId ?? unnamedRule} ${error.message}`,
    );
  const hidden = errors.length - lines.length;
  return [...lines, ...(hidden > 0 ? [`+${hidden} more`] : [])].join("\n");
}
