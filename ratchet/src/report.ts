import { ACTION_ID } from "./action-id.js";
import { MODES, type Mode } from "./inputs.js";
import type { Increase, SuppressionDiff } from "./ratchet.js";
import type { RuleFilter } from "./suppressions.js";

export const REPORT_MARKER = `<!-- ${ACTION_ID} -->`;

export interface Report {
  rules: RuleFilter;
  suppressionsLocation: string;
  mode: Mode;
  diff: SuppressionDiff;
  increases: readonly Increase[];
  unpruned: number;
}

const plural = (count: number, one: string, many: string): string =>
  `${count} ${count === 1 ? one : many}`;

const signed = (value: number): string => (value > 0 ? `+${value}` : `${value}`);

const filterLine = (rules: RuleFilter): string =>
  rules.length === 0
    ? "Rules: every rule."
    : `Rules: ${rules.map((rule) => `\`${rule}\``).join(", ")}.`;

export function renderDiffTable(diff: SuppressionDiff): string[] {
  return [
    "| Rule | Before | After | Change |",
    "| --- | ---: | ---: | ---: |",
    ...diff.rules.map(
      (row) => `| \`${row.rule}\` | ${row.before} | ${row.after} | ${signed(row.change)} |`,
    ),
    `| **Total** | ${diff.total.before} | ${diff.total.after} | ${signed(diff.total.change)} |`,
  ];
}

const increaseLine = (increase: Increase): string =>
  increase.base === 0
    ? `- New suppression: \`${increase.rule}\` in \`${increase.file}\` (${increase.head}).`
    : `- More suppressions: \`${increase.rule}\` in \`${increase.file}\` went from ${increase.base} to ${increase.head}.`;

function unprunedLine(report: Report): string[] {
  if (report.unpruned === 0) {
    return [];
  }
  const verdict = report.mode === MODES.fail ? "This fails the check." : "This is a warning.";
  return [
    `- ${plural(report.unpruned, "suppression no longer occurs", "suppressions no longer occur")}. Run \`eslint --prune-suppressions\` and commit \`${report.suppressionsLocation}\`. ${verdict}`,
  ];
}

function problems(report: Report): string[] {
  const lines = [...report.increases.map(increaseLine), ...unprunedLine(report)];
  return lines.length === 0 ? [] : ["", "### Problems", "", ...lines];
}

export const renderReport = (report: Report): string =>
  [
    REPORT_MARKER,
    "## ESLint suppressions",
    "",
    filterLine(report.rules),
    "Before is the merge base. After is this branch once ESLint prunes suppressions that no longer occur.",
    "",
    ...renderDiffTable(report.diff),
    ...problems(report),
    "",
  ].join("\n");
