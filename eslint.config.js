import js from "@eslint/js";
import { defineConfig } from "eslint/config";
import eslintPlugin from "eslint-plugin-eslint-plugin";
import tseslint from "typescript-eslint";

import agentComments from "./dist/index.js";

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
  { ignores: ["dist/", "coverage/"] },
  js.configs.recommended,
  tseslint.configs.recommended,
  { files: ["src/**/*.ts"], extends: [eslintPlugin.configs.recommended] },
  {
    plugins: { "agent-comments": agentComments },
    rules: { "agent-comments/no-comments": "error" },
  },
  {
    files: ["src/options.ts"],
    rules: { "agent-comments/no-comments": "off", ...banEverythingExceptTypes },
  },
);
