import type { ESLint } from "eslint";

import packageJson from "../package.json" with { type: "json" };
import { rules } from "./rules/index.js";
import { SETTINGS_KEY } from "./settings.js";

export type { CommentType } from "./comment-types.js";
export type {
  AgentCommentsSettings,
  NoCommentsContext,
  NoCommentsOptions,
  TargetRuleOptions,
} from "./options.js";
export type { IgnoredTrait, Trait } from "./traits.js";

type ESLintRules = NonNullable<ESLint.Plugin["rules"]>;

const plugin = {
  meta: { name: packageJson.name, version: packageJson.version, namespace: SETTINGS_KEY },
  rules: rules as unknown as ESLintRules,
} satisfies ESLint.Plugin;

export default plugin;
