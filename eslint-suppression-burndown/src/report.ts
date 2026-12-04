import { createHash } from "node:crypto";
import { posix } from "node:path";
import { ACTION_ID } from "./action-id.js";
import { UNPRUNED_POLICIES, type UnprunedPolicy } from "./inputs.js";
import type { Increase, SuppressionDiff } from "./suppression-changes.js";
import type { RuleFilter } from "./suppressions.js";

const MARKER_HASH_LENGTH = 12;

export interface ReportSubject {
  workingDirectory: string;
  suppressionsLocation: string;
  rules: RuleFilter;
}

export function reportMarker(subject: ReportSubject): string {
  const key = JSON.stringify([
    subject.workingDirectory,
    subject.suppressionsLocation,
    subject.rules.toSorted(),
  ]);
  const hash = createHash("sha256").update(key).digest("hex").slice(0, MARKER_HASH_LENGTH);
  return `<!-- ${ACTION_ID}:${hash} -->`;
}

export interface Report extends ReportSubject {
  unprunedPolicy: UnprunedPolicy;
  baseHasFile: boolean;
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
  const verdict =
    report.unprunedPolicy === UNPRUNED_POLICIES.fail
      ? "This fails the check."
      : "This is a warning.";
  return [
    `- ${plural(report.unpruned, "suppression no longer occurs", "suppressions no longer occur")}. Run \`eslint --prune-suppressions\` and commit \`${report.suppressionsLocation}\`. ${verdict}`,
  ];
}

function problems(report: Report): string[] {
  const lines = [...report.increases.map(increaseLine), ...unprunedLine(report)];
  return lines.length === 0 ? [] : ["", "### Problems", "", ...lines];
}

const subjectLine = (report: Report): string =>
  `File: \`${posix.join(report.workingDirectory, report.suppressionsLocation)}\`. ${filterLine(report.rules)}`;

const comparisonLine = (report: Report): string =>
  report.baseHasFile
    ? "Before is the merge base. After is this branch once ESLint prunes suppressions that no longer occur."
    : "The merge base has no suppressions file, so these counts are the starting point. After is this branch once ESLint prunes suppressions that no longer occur.";

export const renderReport = (report: Report): string =>
  [
    reportMarker(report),
    "## ESLint suppressions",
    "",
    subjectLine(report),
    comparisonLine(report),
    "",
    ...renderDiffTable(report.diff),
    ...problems(report),
    "",
  ].join("\n");
