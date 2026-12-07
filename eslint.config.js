import js from "@eslint/js";
import vitest from "@vitest/eslint-plugin";
import { defineConfig } from "eslint/config";
import agentComments from "eslint-plugin-agent-comments";
import agentTypes from "eslint-plugin-agent-types";
import eslintPlugin from "eslint-plugin-eslint-plugin";
import tseslint from "typescript-eslint";

const banEverythingExceptTypes = {
  "agent-comments/no-file-header-comments": "error",
  "agent-comments/no-trailing-comments": "error",
  "agent-comments/no-statement-comments": "error",
  "agent-comments/no-function-comments": "error",
  "agent-comments/no-variable-comments": "error",
  "agent-comments/no-class-comments": "error",
  "agent-comments/no-class-member-comments": "error",
  "agent-comments/no-enum-comments": "error",
  "agent-comments/no-enum-member-comments": "error",
  "agent-comments/no-namespace-comments": "error",
};

const sizeAndComplexity = {
  "max-lines": ["error", { max: 300, skipBlankLines: true, skipComments: true }],
  "max-lines-per-function": ["error", { max: 50, skipBlankLines: true, skipComments: true }],
  "max-statements": ["error", 15],
  complexity: ["error", 10],
  "max-depth": ["error", 4],
  "max-params": ["error", 4],
};

const singleCaseAssertions = {
  "no-restricted-syntax": [
    "error",
    {
      selector:
        "CallExpression[callee.name='expect'] > :matches(ConditionalExpression, LogicalExpression)",
      message:
        "Assert one case: narrow with assert() from vitest first, then expect a single value.",
    },
  ],
};

const testSuiteBlocks = {
  "max-lines-per-function": "off",
  "max-statements": "off",
};

export default defineConfig(
  {
    ignores: [
      "**/dist/",
      "**/coverage/",
      "**/.turbo/",
      "bench/fixtures/",
      "bench/harbor/build/",
      "bench/harbor/acceptance/",
    ],
  },
  js.configs.recommended,
  { rules: { "prefer-const": "error" } },
  tseslint.configs.recommended,
  { rules: sizeAndComplexity },
  {
    files: ["**/*.ts"],
    extends: [tseslint.configs.strictTypeChecked, tseslint.configs.stylisticTypeChecked],
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: {
      "@typescript-eslint/restrict-template-expressions": ["error", { allowNumber: true }],
      "@typescript-eslint/switch-exhaustiveness-check": [
        "error",
        { considerDefaultExhaustiveForUnions: true },
      ],
    },
  },
  {
    files: ["**/tests/**"],
    extends: [vitest.configs.recommended],
    rules: {
      ...testSuiteBlocks,
      "vitest/expect-expect": ["error", { assertFunctionNames: ["expect", "expectTypeOf"] }],
      "vitest/no-conditional-in-test": "error",
      "vitest/prefer-each": "error",
      "vitest/prefer-expect-resolves": "error",
      "vitest/prefer-strict-equal": "error",
      "vitest/require-mock-type-parameters": "error",
    },
  },
  { files: ["packages/eslint-plugin-*/src/**/*.ts"], extends: [eslintPlugin.configs.recommended] },
  { files: ["**/*.ts"], ignores: ["**/tests/**"], extends: [agentTypes.configs.recommended] },
  {
    plugins: { "agent-comments": agentComments },
    rules: { "agent-comments/no-comments": "error" },
  },
  {
    files: ["packages/*/src/options.ts"],
    rules: { "agent-comments/no-comments": "off", ...banEverythingExceptTypes },
  },
  { files: ["**/tests/**"], rules: singleCaseAssertions },
);
