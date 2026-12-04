import agentComments from "eslint-plugin-agent-comments";

export interface Category {
  name: string;
  ruleId: string;
}

const RULES_OUTSIDE_TARGETS: ReadonlySet<string> = new Set(["no-comments"]);

const categoryName = (ruleName: string): string =>
  ruleName.replace(/^no-/, "").replace(/-comments$/, "");

export const PLUGIN_NAMESPACE = agentComments.meta.namespace;

export const CATEGORIES: readonly Category[] = Object.keys(agentComments.rules)
  .filter((ruleName) => !RULES_OUTSIDE_TARGETS.has(ruleName))
  .map((ruleName) => ({
    name: categoryName(ruleName),
    ruleId: `${PLUGIN_NAMESPACE}/${ruleName}`,
  }));
