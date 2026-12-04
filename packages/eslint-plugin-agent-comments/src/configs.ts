import type { ESLint, Linter } from "eslint";

import { SETTINGS_KEY } from "./settings.js";

const onlyExported: Linter.RuleEntry = ["error", { ignores: ["exported"] }];

const recommendedRules: Linter.RulesRecord = {
  [`${SETTINGS_KEY}/no-file-header-comments`]: "error",
  [`${SETTINGS_KEY}/no-statement-comments`]: "error",
  [`${SETTINGS_KEY}/no-trailing-comments`]: "error",
  [`${SETTINGS_KEY}/no-function-comments`]: onlyExported,
  [`${SETTINGS_KEY}/no-variable-comments`]: onlyExported,
  [`${SETTINGS_KEY}/no-class-comments`]: onlyExported,
  [`${SETTINGS_KEY}/no-class-member-comments`]: onlyExported,
  [`${SETTINGS_KEY}/no-enum-comments`]: onlyExported,
  [`${SETTINGS_KEY}/no-enum-member-comments`]: onlyExported,
  [`${SETTINGS_KEY}/no-type-comments`]: onlyExported,
  [`${SETTINGS_KEY}/no-type-member-comments`]: onlyExported,
  [`${SETTINGS_KEY}/no-namespace-comments`]: onlyExported,
};

const strictRules: Linter.RulesRecord = {
  [`${SETTINGS_KEY}/no-comments`]: "error",
};

export type Configs = Record<"recommended" | "strict", Linter.Config>;

export function createConfigs(plugin: ESLint.Plugin): Configs {
  const plugins = { [SETTINGS_KEY]: plugin };
  return {
    recommended: { name: `${SETTINGS_KEY}/recommended`, plugins, rules: recommendedRules },
    strict: { name: `${SETTINGS_KEY}/strict`, plugins, rules: strictRules },
  };
}
