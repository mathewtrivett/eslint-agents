import type { TSESLint } from "@typescript-eslint/utils";

import packageJson from "../package.json" with { type: "json" };
import { rules } from "./rules/index.js";
import { SETTINGS_KEY } from "./settings.js";

export type { CommentType } from "./comment-types.js";
export type { NoCommentsContext, NoCommentsOptions } from "./rules/no-comments.js";
export type { PlaceRuleOptions } from "./place-rule.js";
export type { AgentCommentsSettings } from "./settings.js";

const plugin = {
  meta: { name: packageJson.name, version: packageJson.version, namespace: SETTINGS_KEY },
  rules,
  configs: {} as Record<"recommended", TSESLint.FlatConfig.Config>,
};

plugin.configs.recommended = {
  name: `${SETTINGS_KEY}/recommended`,
  plugins: { [SETTINGS_KEY]: plugin },
  rules: {
    [`${SETTINGS_KEY}/no-file-header-comments`]: "error",
    [`${SETTINGS_KEY}/no-trailing-comments`]: "error",
    [`${SETTINGS_KEY}/no-statement-comments`]: "error",
    [`${SETTINGS_KEY}/no-internal-comments`]: "error",
    [`${SETTINGS_KEY}/no-implementation-comments`]: "error",
  },
};

export default plugin;
