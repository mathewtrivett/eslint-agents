import type { TSESLint } from "@typescript-eslint/utils";
import type { ESLint, Linter } from "eslint";

import { createPreset, type ConfigsFactory } from "./configs.js";
import type { PackageMeta } from "./package-meta.js";

export type RuleModules<RuleName extends string> = Record<RuleName, TSESLint.AnyRuleModule>;

export interface PluginDefinition<RuleName extends string, Configs> {
  packageJson: PackageMeta;
  namespace: string;
  rules: RuleModules<RuleName>;
  configs: ConfigsFactory<NoInfer<RuleName>, Configs>;
}

export interface ConfiguredPlugin<Configs extends Record<string, Linter.Config>>
  extends ESLint.Plugin {
  configs: Configs;
}

type ESLintRules = NonNullable<ESLint.Plugin["rules"]>;

export function definePlugin<
  RuleName extends string,
  Configs extends Record<string, Linter.Config>,
>({
  packageJson,
  namespace,
  rules,
  configs,
}: PluginDefinition<RuleName, Configs>): ConfiguredPlugin<Configs> {
  const plugin: ESLint.Plugin = {
    meta: { name: packageJson.name, version: packageJson.version, namespace },
    rules: rules as unknown as ESLintRules,
  };
  return Object.assign(plugin, { configs: configs(createPreset(namespace, plugin)) });
}
