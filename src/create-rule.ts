import { ESLintUtils } from "@typescript-eslint/utils";

export const createRule = ESLintUtils.RuleCreator(
  (name) =>
    `https://github.com/mathewtrivett/eslint-plugin-agent-comments/blob/main/docs/rules/${name}.md`,
);
