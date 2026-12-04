import { isRecord } from "./json.js";

export const SCOPES = { agentComments: "agent-comments", all: "all" } as const;

export type Scope = (typeof SCOPES)[keyof typeof SCOPES];

export const AGENT_COMMENTS_RULE_PREFIX = "agent-comments/";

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

export const isRuleInScope = (rule: string, scope: Scope): boolean =>
  scope === SCOPES.all || rule.startsWith(AGENT_COMMENTS_RULE_PREFIX);

export const inScope = (suppressions: Suppressions, scope: Scope): Suppressions =>
  suppressions.filter((entry) => isRuleInScope(entry.rule, scope));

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
