import type { ESLint, Linter } from "eslint";
import { definePlugin } from "eslint-agents-kit";

import packageJson from "../package.json" with { type: "json" };
import { createConfigs } from "./configs.js";
import { PLUGIN_NAMESPACE } from "./namespace.js";
import { rules } from "./rules/index.js";

export type { Target } from "./classification.js";
export type { CommentType } from "./comment-types.js";
export type { AgentCommentsDocs } from "./create-rule.js";
export type {
  AgentCommentsSettings,
  NoCommentsContext,
  NoCommentsOptions,
  TargetRuleOptions,
} from "./options.js";
export type { Trait } from "./classification.js";
export type { IgnoredTrait } from "./traits.js";

export type AgentCommentsPlugin = ESLint.Plugin & {
  configs: Record<"recommended" | "strict", Linter.Config>;
};

const plugin: AgentCommentsPlugin = definePlugin({
  packageJson,
  namespace: PLUGIN_NAMESPACE,
  rules,
  configs: createConfigs,
});

export default plugin;
