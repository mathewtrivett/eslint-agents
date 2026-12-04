import * as typescriptParser from "@typescript-eslint/parser";
import { defineConfig } from "eslint/config";
import agentComments from "eslint-plugin-agent-comments";

export default defineConfig(
  { ignores: ["node_modules/", "dist/"] },
  {
    files: ["**/*.ts"],
    languageOptions: { parser: typescriptParser },
    plugins: { "agent-comments": agentComments },
  },
  {
    files: ["src/**/*.ts"],
    rules: {
      "agent-comments/no-file-header-comments": "error",
      "agent-comments/no-trailing-comments": "error",
      "agent-comments/no-statement-comments": "error",
      "agent-comments/no-function-comments": ["error", { ignores: ["exported"] }],
      "agent-comments/no-variable-comments": ["error", { ignores: ["exported"] }],
      "agent-comments/no-class-comments": ["error", { ignores: ["!implements"] }],
      "agent-comments/no-class-member-comments": [
        "error",
        { ignores: ["!implements", "protected", "private", "static"] },
      ],
    },
  },
  {
    files: ["tests/**/*.ts"],
    rules: { "agent-comments/no-comments": "error" },
  },
);
