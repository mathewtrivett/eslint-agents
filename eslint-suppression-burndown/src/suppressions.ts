import { isRecord } from "./json.js";

export type RuleFilter = readonly string[];

const PLUGIN_PREFIX_END = "/";

export interface SuppressionEntry {
  file: string;
  rule: string;
  count: number;
}

export type Suppressions = readonly SuppressionEntry[];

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

export const parseRuleFilter = (text: string): RuleFilter =>
  text
    .split(/[\s,]+/)
    .map((rule) => rule.trim())
    .filter((rule) => rule !== "");

const matchesFilterEntry = (rule: string, entry: string): boolean =>
  entry.endsWith(PLUGIN_PREFIX_END) ? rule.startsWith(entry) : rule === entry;

export const isSelected = (rule: string, filter: RuleFilter): boolean =>
  filter.length === 0 || filter.some((entry) => matchesFilterEntry(rule, entry));

export const selectRules = (suppressions: Suppressions, filter: RuleFilter): Suppressions =>
  suppressions.filter((entry) => isSelected(entry.rule, filter));

export const totalCount = (suppressions: Suppressions): number =>
  suppressions.reduce((total, entry) => total + entry.count, 0);

export function countBy(
  suppressions: Suppressions,
  key: (entry: SuppressionEntry) => string,
): ReadonlyMap<string, number> {
  const counts = new Map<string, number>();
  for (const entry of suppressions) {
    counts.set(key(entry), (counts.get(key(entry)) ?? 0) + entry.count);
  }
  return counts;
}
