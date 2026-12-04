import { countBy, totalCount, type SuppressionEntry, type Suppressions } from "./suppressions.js";

export interface Increase {
  file: string;
  rule: string;
  base: number;
  head: number;
}

export interface SuppressionCountChange {
  before: number;
  after: number;
  change: number;
}

export interface RuleCountChange extends SuppressionCountChange {
  rule: string;
}

export interface SuppressionDiff {
  rules: RuleCountChange[];
  total: SuppressionCountChange;
}

const entryKey = (entry: Pick<SuppressionEntry, "file" | "rule">): string =>
  JSON.stringify([entry.file, entry.rule]);

export function findIncreases(base: Suppressions, head: Suppressions): Increase[] {
  const baseCounts = countBy(base, entryKey);
  return head
    .map((entry) => ({
      file: entry.file,
      rule: entry.rule,
      base: baseCounts.get(entryKey(entry)) ?? 0,
      head: entry.count,
    }))
    .filter((increase) => increase.head > increase.base || !baseCounts.has(entryKey(increase)));
}

const countChange = (before: number, after: number): SuppressionCountChange => ({
  before,
  after,
  change: after - before,
});

export function diffByRule(before: Suppressions, after: Suppressions): SuppressionDiff {
  const beforeCounts = countBy(before, (entry) => entry.rule);
  const afterCounts = countBy(after, (entry) => entry.rule);
  const rules = [...new Set([...beforeCounts.keys(), ...afterCounts.keys()])]
    .toSorted((left, right) => left.localeCompare(right))
    .map((rule) => ({
      rule,
      ...countChange(beforeCounts.get(rule) ?? 0, afterCounts.get(rule) ?? 0),
    }))
    .filter((row) => row.change !== 0);
  return { rules, total: countChange(totalCount(before), totalCount(after)) };
}

export const sameSuppressions = (left: Suppressions, right: Suppressions): boolean =>
  findIncreases(left, right).length === 0 && findIncreases(right, left).length === 0;

export const followRenames = (
  suppressions: Suppressions,
  renames: ReadonlyMap<string, string>,
): Suppressions =>
  suppressions.map((entry) => ({ ...entry, file: renames.get(entry.file) ?? entry.file }));
