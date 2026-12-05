import type { ESLint } from "eslint";

import packageJson from "../package.json" with { type: "json" };
import { createConfigs, type Configs } from "./configs.js";
import { rules } from "./rules/index.js";
import { PLUGIN_NAMESPACE } from "./settings.js";

export type { NoInlineObjectTypesOptions } from "./options.js";

type ESLintRules = NonNullable<ESLint.Plugin["rules"]>;

export type AgentTypesPlugin = ESLint.Plugin & { configs: Configs };

const base = {
  meta: { name: packageJson.name, version: packageJson.version, namespace: PLUGIN_NAMESPACE },
  rules: rules as unknown as ESLintRules,
} satisfies ESLint.Plugin;

const plugin: AgentTypesPlugin = Object.assign(base, {
  configs: createConfigs(base),
});

export default plugin;
