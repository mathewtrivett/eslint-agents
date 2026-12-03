import { ESLintUtils } from "@typescript-eslint/utils";

export const createRule = ESLintUtils.RuleCreator(
  (name) =>
    `https://github.com/mathewtrivett/eslint-agents/blob/main/packages/eslint-plugin-agent-comments/docs/rules/${name}.md`,
);
