import type { ESLint, Linter } from "eslint";

import { PLUGIN_NAMESPACE } from "./settings.js";

const recommendedRules: Linter.RulesRecord = {
  [`${PLUGIN_NAMESPACE}/no-inline-object-types`]: "error",
};

export type Configs = Record<"recommended", Linter.Config>;

export function createConfigs(plugin: ESLint.Plugin): Configs {
  const plugins = { [PLUGIN_NAMESPACE]: plugin };
  return {
    recommended: { name: `${PLUGIN_NAMESPACE}/recommended`, plugins, rules: recommendedRules },
  };
}
