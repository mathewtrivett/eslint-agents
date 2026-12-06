import { ESLintUtils } from "@typescript-eslint/utils";

import type { Target } from "./classification.js";

export interface AgentCommentsDocs {
  target?: Target;
}

export const createRule = ESLintUtils.RuleCreator<AgentCommentsDocs>(
  (name) =>
    `https://github.com/mathewtrivett/eslint-agents/blob/main/packages/eslint-plugin-agent-comments/docs/rules/${name}.md`,
);
