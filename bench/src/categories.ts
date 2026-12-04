import agentComments from "eslint-plugin-agent-comments";

export interface Category {
  name: string;
  ruleId: string;
}

const isRecord = (value: unknown): value is Readonly<Record<string, unknown>> =>
  typeof value === "object" && value !== null;

export function targetOf(rule: unknown): string | undefined {
  if (!isRecord(rule) || !isRecord(rule.meta) || !isRecord(rule.meta.docs)) return undefined;
  const { target } = rule.meta.docs;
  return typeof target === "string" ? target : undefined;
}

function pluginNamespace(): string {
  const namespace = agentComments.meta?.namespace;
  if (namespace === undefined) throw new Error("eslint-plugin-agent-comments has no namespace.");
  return namespace;
}

export const PLUGIN_NAMESPACE = pluginNamespace();

export const CATEGORIES: readonly Category[] = Object.entries(agentComments.rules ?? {}).flatMap(
  ([ruleName, rule]) => {
    const target = targetOf(rule);
    return target === undefined
      ? []
      : [{ name: target, ruleId: `${PLUGIN_NAMESPACE}/${ruleName}` }];
  },
);
