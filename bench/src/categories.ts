import agentComments from "eslint-plugin-agent-comments";

export interface Category {
  name: string;
  ruleId: string;
}

export const PLUGIN_NAMESPACE = agentComments.meta.namespace;

export const CATEGORIES: readonly Category[] = Object.entries(agentComments.rules).flatMap(
  ([ruleName, rule]) => {
    const target = rule.meta.docs?.target;
    return target === undefined
      ? []
      : [{ name: target, ruleId: `${PLUGIN_NAMESPACE}/${ruleName}` }];
  },
);
