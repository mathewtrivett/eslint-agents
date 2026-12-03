import { ESLintUtils } from "@typescript-eslint/utils";

/** Builds a rule whose documentation link points at its page in this repository. */
export const createRule = ESLintUtils.RuleCreator(
  (name) =>
    `https://github.com/mathewtrivett/eslint-plugin-agent-comments/blob/main/docs/rules/${name}.md`,
);
