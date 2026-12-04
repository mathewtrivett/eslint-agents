import tsParser from "@typescript-eslint/parser";
import { Linter } from "eslint";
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
  FIXABLE_RULES.map((name) => [`agent-comments/${name}`, ["error", { fix: true }]]),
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
    const report = fixWith(code, { "agent-comments/no-comments": ["error", { fix: true }] });
    expect(report.output).toBe(
      "// header\n\n/** Adds. */\nexport function add() {\n  return 1;\n}",
    );
  });

  it("does not fix unless fix is true", () => {
    const code = "function f() {\n  // narration\n}";
    const report = fixWith(code, { "agent-comments/no-statement-comments": "error" });
    expect(report.fixed).toBe(false);
  });

  it.each(Object.keys(agentComments.rules ?? {}))("%s takes fix only if it can fix", (name) => {
    const verify = (): Linter.LintMessage[] =>
      new Linter().verify(
        "const a = 1;",
        linterConfig({ [`agent-comments/${name}`]: ["error", { fix: true }] }),
        "src/fixture.ts",
      );
    if (FIXABLE_RULES.includes(name)) {
      expect(verify()).toEqual([]);
    } else {
      expect(verify).toThrow(
        /Value \{"fix":true\} should NOT have additional properties|additional properties/,
      );
    }
  });
});
