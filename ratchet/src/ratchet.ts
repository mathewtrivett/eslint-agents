import { countBy, type SuppressionEntry, type Suppressions } from "./suppressions.js";

export interface Increase {
  file: string;
  rule: string;
  base: number;
  head: number;
}

export interface RuleChange {
  rule: string;
  base: number;
  head: number;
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

function compareCounts(
  base: ReadonlyMap<string, number>,
  head: ReadonlyMap<string, number>,
): { key: string; base: number; head: number }[] {
  const keys = new Set([...base.keys(), ...head.keys()]);
  return [...keys]
    .map((key) => ({ key, base: base.get(key) ?? 0, head: head.get(key) ?? 0 }))
    .filter((change) => change.base !== change.head)
    .toSorted((left, right) => left.key.localeCompare(right.key));
}

export const compareRules = (base: Suppressions, head: Suppressions): RuleChange[] =>
  compareCounts(
    countBy(base, (entry) => entry.rule),
    countBy(head, (entry) => entry.rule),
  ).map(({ key, ...counts }) => ({ rule: key, ...counts }));

export const filesWithFewerSuppressions = (base: Suppressions, head: Suppressions): string[] =>
  compareCounts(
    countBy(base, (entry) => entry.file),
    countBy(head, (entry) => entry.file),
  )
    .filter((change) => change.head < change.base)
    .map((change) => change.key);

export const sameSuppressions = (left: Suppressions, right: Suppressions): boolean =>
  findIncreases(left, right).length === 0 && findIncreases(right, left).length === 0;
