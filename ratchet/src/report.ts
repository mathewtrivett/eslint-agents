import { MODES, type Mode } from "./inputs.js";
import type { Increase, RuleChange } from "./ratchet.js";
import { AGENT_COMMENTS_RULE_PREFIX, SCOPES, type Scope } from "./suppressions.js";
import { CHARACTERS_PER_TOKEN } from "./tokens.js";

export const REPORT_MARKER = "<!-- eslint-ratchet -->";

export interface Report {
  scope: Scope;
  suppressionsLocation: string;
  mode: Mode;
  changes: readonly RuleChange[];
  increases: readonly Increase[];
  unpruned: number;
  remaining: number;
  commentCharactersRemoved: number;
  tokens: number;
}

const plural = (count: number, one: string, many: string): string =>
  `${count} ${count === 1 ? one : many}`;

const signed = (value: number): string => (value > 0 ? `+${value}` : `${value}`);

const scopeLine = (scope: Scope): string =>
  scope === SCOPES.all
    ? "Scope: every rule."
    : `Scope: rules that start with \`${AGENT_COMMENTS_RULE_PREFIX}\`.`;

function changesTable(changes: readonly RuleChange[]): string[] {
  if (changes.length === 0) {
    return ["No suppression counts changed."];
  }
  return [
    "| Rule | Base | Head | Change |",
    "| --- | ---: | ---: | ---: |",
    ...changes.map(
      (change) =>
        `| \`${change.rule}\` | ${change.base} | ${change.head} | ${signed(change.head - change.base)} |`,
    ),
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
    scopeLine(report.scope),
    "",
    ...changesTable(report.changes),
    "",
    `Remaining: ${plural(report.remaining, "suppressed violation", "suppressed violations")}.`,
    `Comment tokens removed: about ${report.tokens} (${plural(report.commentCharactersRemoved, "character", "characters")} / ${CHARACTERS_PER_TOKEN}).`,
    ...problems(report),
    "",
  ].join("\n");
