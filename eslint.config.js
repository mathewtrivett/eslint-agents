import js from "@eslint/js";
import { defineConfig } from "eslint/config";
import agentComments from "eslint-plugin-agent-comments";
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

export default defineConfig(
  { ignores: ["**/dist/", "**/coverage/", "**/.turbo/", "bench/fixtures/", "bench/runs/"] },
  js.configs.recommended,
  tseslint.configs.recommended,
  { files: ["packages/eslint-plugin-*/src/**/*.ts"], extends: [eslintPlugin.configs.recommended] },
  {
    plugins: { "agent-comments": agentComments },
    rules: { "agent-comments/no-comments": "error" },
  },
  {
    files: ["packages/*/src/options.ts"],
    rules: { "agent-comments/no-comments": "off", ...banEverythingExceptTypes },
  },
);
