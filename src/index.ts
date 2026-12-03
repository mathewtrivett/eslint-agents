import packageJson from "../package.json" with { type: "json" };
import { rules } from "./rules/index.js";
import { SETTINGS_KEY } from "./settings.js";

export type { Accessibility } from "./classifier.js";
export type { CommentType } from "./comment-types.js";
export type { NoCommentsContext, NoCommentsOptions } from "./rules/no-comments.js";
export type { AgentCommentsSettings } from "./settings.js";
export type { TargetRuleOptions } from "./target-rule.js";

const plugin = {
  meta: { name: packageJson.name, version: packageJson.version, namespace: SETTINGS_KEY },
  rules,
};

export default plugin;
