import type { ESLint, Linter } from "eslint";
import { definePlugin } from "eslint-agents-kit";

import packageJson from "../package.json" with { type: "json" };
import { createConfigs } from "./configs.js";
import { PLUGIN_NAMESPACE } from "./namespace.js";
import { rules } from "./rules/index.js";

export type { NoInlineObjectTypesOptions } from "./options.js";

export type AgentTypesPlugin = ESLint.Plugin & { configs: Record<"recommended", Linter.Config> };

const plugin: AgentTypesPlugin = definePlugin({
  packageJson,
  namespace: PLUGIN_NAMESPACE,
  rules,
  configs: createConfigs,
});

export default plugin;
