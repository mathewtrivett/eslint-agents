import agentComments from "eslint-plugin-agent-comments";

export interface Category {
  name: string;
  ruleId: string;
}

export const RULE_OUTSIDE_TARGETS = "no-comments";

const categoryName = (ruleName: string): string =>
  ruleName.replace(/^no-/, "").replace(/-comments$/, "");

export const PLUGIN_NAMESPACE = agentComments.meta.namespace;

export const CATEGORIES: readonly Category[] = Object.keys(agentComments.rules)
  .filter((ruleName) => ruleName !== RULE_OUTSIDE_TARGETS)
  .map((ruleName) => ({
    name: categoryName(ruleName),
    ruleId: `${PLUGIN_NAMESPACE}/${ruleName}`,
  }));
