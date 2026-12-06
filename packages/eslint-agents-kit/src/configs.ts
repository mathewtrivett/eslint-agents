import type { ESLint, Linter } from "eslint";

export type PresetRules<RuleName extends string> = Partial<Record<RuleName, Linter.RuleEntry>>;

export type Preset<RuleName extends string> = (
  name: string,
  rules: PresetRules<RuleName>,
) => Linter.Config;

export type ConfigsFactory<RuleName extends string, Configs> = (
  preset: Preset<RuleName>,
) => Configs;

const namespaced = (
  namespace: string,
  rules: Partial<Linter.RulesRecord>,
): Partial<Linter.RulesRecord> =>
  Object.fromEntries(Object.entries(rules).map(([rule, entry]) => [`${namespace}/${rule}`, entry]));

export function createPreset<RuleName extends string>(
  namespace: string,
  plugin: ESLint.Plugin,
): Preset<RuleName> {
  const plugins = { [namespace]: plugin };
  return (name, rules) => ({
    name: `${namespace}/${name}`,
    plugins,
    rules: namespaced(namespace, rules),
  });
}
