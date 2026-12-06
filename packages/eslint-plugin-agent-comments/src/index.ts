import type { ESLint } from "eslint";

import packageJson from "../package.json" with { type: "json" };
import { createConfigs, type Configs } from "./configs.js";
import { rules } from "./rules/index.js";
import { SETTINGS_KEY } from "./settings.js";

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

type ESLintRules = NonNullable<ESLint.Plugin["rules"]>;

export type AgentCommentsPlugin = ESLint.Plugin & { configs: Configs };

const base = {
  meta: { name: packageJson.name, version: packageJson.version, namespace: SETTINGS_KEY },
  rules: rules as unknown as ESLintRules,
} satisfies ESLint.Plugin;

const plugin: AgentCommentsPlugin = Object.assign(base, {
  configs: createConfigs(base),
});

export default plugin;
