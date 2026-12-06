import { assert, describe, expect, it } from "vitest";

import { createRuleCreator, definePlugin, type PackageMeta } from "../src/index.js";

const packageJson: PackageMeta = {
  name: "eslint-plugin-example",
  version: "1.2.3",
  repository: {
    url: "git+https://github.com/example/example.git",
    directory: "packages/eslint-plugin-example",
  },
};

const createRule = createRuleCreator(packageJson);

const noThing = createRule({
  name: "no-thing",
  meta: {
    type: "problem",
    docs: { description: "Disallow a thing." },
    messages: { thing: "No thing." },
    schema: [],
  },
  defaultOptions: [],
  create: () => ({}),
});

const plugin = definePlugin({
  packageJson,
  namespace: "example",
  rules: { "no-thing": noThing },
  configs: (preset) => ({
    recommended: preset("recommended", { "no-thing": "warn" }),
    strict: preset("strict", { "no-thing": "error" }),
  }),
});

describe("definePlugin", () => {
  it("takes its meta from the package and the namespace", () => {
    expect(plugin.meta).toStrictEqual({
      name: "eslint-plugin-example",
      version: "1.2.3",
      namespace: "example",
    });
  });

  it("exposes the rules under their own names", () => {
    expect(plugin.rules).toStrictEqual({ "no-thing": noThing });
  });

  it.each([
    { preset: "recommended", entry: "warn" },
    { preset: "strict", entry: "error" },
  ] as const)("names the $preset config and its rules under the namespace", ({ preset, entry }) => {
    expect(plugin.configs[preset]).toStrictEqual({
      name: `example/${preset}`,
      plugins: { example: plugin },
      rules: { "example/no-thing": entry },
    });
  });

  it("registers the plugin itself in each config", () => {
    const registered = plugin.configs.recommended.plugins;
    assert(registered !== undefined);
    expect(registered.example).toBe(plugin);
  });
});

describe("createRuleCreator", () => {
  it("links each rule to its docs in the package's directory", () => {
    const { docs } = noThing.meta;
    assert(docs !== undefined);
    expect(docs.url).toBe(
      "https://github.com/example/example/blob/main/packages/eslint-plugin-example/docs/rules/no-thing.md",
    );
  });
});
