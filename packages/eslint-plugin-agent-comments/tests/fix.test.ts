import js from "@eslint/js";
import tsParser from "@typescript-eslint/parser";
import { ESLint, Linter } from "eslint";
import { describe, expect, it } from "vitest";

import agentComments from "../src/index.js";

const FIXABLE_RULES = ["no-statement-comments", "no-trailing-comments", "no-comments"];

const linterConfig = (rules: Linter.RulesRecord): Linter.Config[] => [
  {
    files: ["**/*.ts"],
    languageOptions: { parser: tsParser },
    plugins: { "agent-comments": agentComments },
    rules,
  },
];

const fixWith = (code: string, rules: Linter.RulesRecord): Linter.FixReport =>
  new Linter().verifyAndFix(code, linterConfig(rules), "src/fixture.ts");

const everyFixableRule: Linter.RulesRecord = Object.fromEntries(
  FIXABLE_RULES.map((name) => [`agent-comments/${name}`, "error"]),
);

const annotated = [
  "// @ts-expect-error the next line is untyped",
  "import legacy from 'legacy';",
  "",
  "export const store = /* @__PURE__ */ createStore();",
  "export const cache = /* #__PURE__ */ createCache();",
  "export const page = () => import(/* webpackChunkName: \"page\" */ './page');",
  "",
  "export function read() {",
  "  /* istanbul ignore next */",
  "  if (legacy) return 1;",
  "  /* c8 ignore next */",
  "  return 2;",
  "}",
  "",
  "// #region helpers",
  "export const helper = () => 1;",
  "// #endregion",
  "",
  "export function scan(cmd: string) {",
  "  // noinspection JSUnusedLocalSymbols",
  "  const unused = 1;",
  "  // cspell:disable-next-line",
  "  run('qwzxv'); // NOSONAR",
  "  run(cmd); // nosemgrep",
  "}",
  "",
  "// @refresh reset",
  "//# sourceMappingURL=fixture.js.map",
  "",
].join("\n");

describe("fix", () => {
  it("leaves bundler, coverage and TypeScript annotations byte-identical", () => {
    const report = fixWith(annotated, everyFixableRule);
    expect(report.fixed).toBe(false);
    expect(report.output).toBe(annotated);
  });

  it("removes narration and keeps the annotations around it", () => {
    const code = [
      "export function read() {",
      "  // read the store",
      "  /* istanbul ignore next */",
      "  return /* @__PURE__ */ create(); // created",
      "}",
    ].join("\n");
    const report = fixWith(code, everyFixableRule);
    expect(report.output).toBe(
      [
        "export function read() {",
        "  /* istanbul ignore next */",
        "  return /* @__PURE__ */ create();",
        "}",
      ].join("\n"),
    );
  });

  it("fixes only statement and trailing comments with no-comments", () => {
    const code =
      "// header\n\n/** Adds. */\nexport function add() {\n  // narration\n  return 1; // one\n}";
    const report = fixWith(code, { "agent-comments/no-comments": "error" });
    expect(report.output).toBe(
      "// header\n\n/** Adds. */\nexport function add() {\n  return 1;\n}",
    );
  });

  it("keeps the lines a counted coverage directive covers", () => {
    const code = [
      "export function f(x: boolean) {",
      "  /* c8 ignore next 3 */",
      "  if (x) {",
      "    // inside",
      "  }",
      "  g();",
      "  // outside",
      "  h();",
      "}",
    ].join("\n");
    const report = fixWith(code, everyFixableRule);
    expect(report.output).toBe(code.replace("  // outside\n", ""));
  });

  it("leaves no new errors under js.configs.recommended", async () => {
    const code = [
      "export function pick(kind, items) {",
      "  // choose by kind",
      "  switch (kind) {",
      '    case "a":',
      "      items.push(1);",
      "    // falls through",
      '    case "b":',
      "      items.push(2);",
      "      break;",
      "    // no default",
      "  }",
      "  try {",
      "    items.pop(); // drop the last",
      "  } catch {",
      "    // ignore",
      "  }",
      "  if (items.length) {",
      "    // nothing yet",
      "  }",
      "  const options = {",
      "    // none",
      "  };",
      "  const order = [",
      "    // none",
      "  ];",
      "  return [options, order];",
      "}",
      "",
    ].join("\n");
    const eslint = new ESLint({
      overrideConfigFile: true,
      overrideConfig: [
        js.configs.recommended,
        {
          files: ["**/*.js"],
          plugins: { "agent-comments": agentComments },
          rules: everyFixableRule,
        },
      ],
      fix: true,
    });
    const [result] = await eslint.lintText(code, { filePath: "src/fixture.js" });
    const coreMessages = result?.messages.filter(
      (message) => !message.ruleId?.startsWith("agent-comments/"),
    );
    expect(coreMessages).toStrictEqual([]);
    expect(result?.output).toBe(
      code.replace("  // choose by kind\n", "").replace(" // drop the last", ""),
    );
  });

  it("leaves comments alone with --fix-type problem,layout", async () => {
    const eslint = new ESLint({
      overrideConfigFile: true,
      overrideConfig: linterConfig(everyFixableRule),
      fix: true,
      fixTypes: ["problem", "layout"],
    });
    const code = "export function f() {\n  // narration\n  return 1; // one\n}\n";
    const [result] = await eslint.lintText(code, { filePath: "src/fixture.ts" });
    expect(result?.output).toBeUndefined();
    expect(result?.messages).toHaveLength(4);
  });

  it.each(Object.keys(agentComments.rules ?? {}))(
    "%s is a suggestion, suggests removal and declares fixable only if it can fix",
    (name) => {
      const meta = agentComments.rules?.[name]?.meta;
      expect(meta?.type).toBe("suggestion");
      expect(meta?.hasSuggestions).toBe(true);
      expect(meta?.fixable).toBe(FIXABLE_RULES.includes(name) ? "code" : undefined);
    },
  );

  it.each(Object.keys(agentComments.rules ?? {}))("%s rejects a fix option", (name) => {
    const verify = (): Linter.LintMessage[] =>
      new Linter().verify(
        "const a = 1;",
        linterConfig({ [`agent-comments/${name}`]: ["error", { fix: true }] }),
        "src/fixture.ts",
      );
    expect(verify).toThrow(/additional properties/);
  });
});
