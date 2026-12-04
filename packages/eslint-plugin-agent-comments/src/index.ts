import packageJson from "../package.json" with { type: "json" };
import { rules } from "./rules/index.js";
import { SETTINGS_KEY } from "./settings.js";

export type { Target } from "./classifier.js";
export type { CommentType } from "./comment-types.js";
export type { AgentCommentsDocs } from "./create-rule.js";
export type {
  AgentCommentsSettings,
  NoCommentsContext,
  NoCommentsOptions,
  TargetRuleOptions,
} from "./options.js";
export type { IgnoredTrait, Trait } from "./traits.js";

const plugin = {
  meta: { name: packageJson.name, version: packageJson.version, namespace: SETTINGS_KEY },
  rules,
};

export default plugin;
