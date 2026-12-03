import js from "@eslint/js";
import { defineConfig } from "eslint/config";
import eslintPlugin from "eslint-plugin-eslint-plugin";
import tseslint from "typescript-eslint";

import agentComments from "./dist/index.js";

export default defineConfig(
  { ignores: ["dist/", "coverage/"] },
  js.configs.recommended,
  tseslint.configs.recommended,
  { files: ["src/rules/**/*.ts"], extends: [eslintPlugin.configs.recommended] },
  { files: ["**/*.ts"], extends: [agentComments.configs.recommended] },
);
