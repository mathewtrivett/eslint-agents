import { matchesGlob } from "node:path";

import { isRecord } from "./json.js";

export interface SuppressionEntry {
  file: string;
  rule: string;
  count: number;
}

export type Suppressions = readonly SuppressionEntry[];

export interface Selection {
  rules: readonly string[];
  files: readonly string[];
}

export const Groupings = {
  Rule: "rule",
  Plugin: "plugin",
  File: "file",
} as const;

export type Grouping = (typeof Groupings)[keyof typeof Groupings];

export type Counts = ReadonlyMap<string, number>;

const PLUGIN_PREFIX_END = "/";

const CORE_PLUGIN = "eslint";

const pluginOf = (rule: string): string => {
  const end = rule.lastIndexOf(PLUGIN_PREFIX_END);
  return end === -1 ? CORE_PLUGIN : rule.slice(0, end);
};

const keyOf: Record<Grouping, (entry: SuppressionEntry) => string> = {
  [Groupings.Rule]: (entry) => entry.rule,
  [Groupings.Plugin]: (entry) => pluginOf(entry.rule),
  [Groupings.File]: (entry) => entry.file,
};

const isCount = (value: unknown): value is number =>
  typeof value === "number" && Number.isInteger(value) && value >= 0;

function parseRuleEntry(file: string, rule: string, value: unknown, source: string) {
  const count = isRecord(value) ? value.count : undefined;
  if (!isCount(count)) {
    throw new Error(`${source}: "${file}" > "${rule}" needs a whole-number "count".`);
  }
  return { file, rule, count };
}

function parseFileEntries(file: string, value: unknown, source: string): SuppressionEntry[] {
  if (!isRecord(value)) {
    throw new Error(`${source}: "${file}" needs an object of rules.`);
  }
  return Object.entries(value).map(([rule, entry]) => parseRuleEntry(file, rule, entry, source));
}

export function parseSuppressions(text: string, source: string): Suppressions {
  const parsed: unknown = JSON.parse(text);
  if (!isRecord(parsed)) {
    throw new Error(`${source} is not an ESLint suppressions file: it needs an object of files.`);
  }
  return Object.entries(parsed).flatMap(([file, rules]) => parseFileEntries(file, rules, source));
}

export const parseList = (text: string): string[] =>
  text
    .split(/[\s,]+/)
    .map((entry) => entry.trim())
    .filter((entry) => entry !== "");

const matchesRule = (rule: string, entry: string): boolean =>
  entry.endsWith(PLUGIN_PREFIX_END) ? rule.startsWith(entry) : rule === entry;

const isSelected = (entry: SuppressionEntry, selection: Selection): boolean =>
  (selection.rules.length === 0 || selection.rules.some((rule) => matchesRule(entry.rule, rule))) &&
  (selection.files.length === 0 || selection.files.some((glob) => matchesGlob(entry.file, glob)));

export function countSuppressions(
  suppressions: Suppressions,
  selection: Selection,
  grouping: Grouping,
): Counts {
  const counts = new Map<string, number>();
  for (const entry of suppressions.filter((each) => isSelected(each, selection))) {
    const key = keyOf[grouping](entry);
    counts.set(key, (counts.get(key) ?? 0) + entry.count);
  }
  return counts;
}

export const totalOf = (counts: Counts): number =>
  [...counts.values()].reduce((total, count) => total + count, 0);
