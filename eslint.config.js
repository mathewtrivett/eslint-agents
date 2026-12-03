import js from "@eslint/js";
import { defineConfig } from "eslint/config";
import eslintPlugin from "eslint-plugin-eslint-plugin";
import tseslint from "typescript-eslint";

import agentComments from "./dist/index.js";

export default defineConfig(
  { ignores: ["dist/", "coverage/"] },
  js.configs.recommended,
  tseslint.configs.recommended,
  { files: ["src/**/*.ts"], extends: [eslintPlugin.configs.recommended] },
  {
    files: ["**/*.ts"],
    plugins: { "agent-comments": agentComments },
    rules: {
      "agent-comments/no-file-header-comments": "error",
      "agent-comments/no-trailing-comments": "error",
      "agent-comments/no-statement-comments": "error",
      "agent-comments/no-function-comments": ["error", { exported: false }],
      "agent-comments/no-variable-comments": ["error", { exported: false }],
      "agent-comments/no-class-comments": ["error", { implements: true }],
      "agent-comments/no-class-member-comments": [
        "error",
        { implements: true, accessibility: ["public"], static: false },
      ],
      "agent-comments/no-enum-member-comments": "error",
    },
  },
  {
    files: ["tests/**/*.ts"],
    plugins: { "agent-comments": agentComments },
    rules: { "agent-comments/no-comments": "error" },
  },
);
