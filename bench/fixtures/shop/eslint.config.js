import * as typescriptParser from "@typescript-eslint/parser";
import { defineConfig } from "eslint/config";

export default defineConfig(
  { ignores: ["node_modules/", "dist/"] },
  {
    files: ["**/*.ts"],
    languageOptions: { parser: typescriptParser },
    rules: {
      eqeqeq: "error",
      "no-debugger": "error",
      "no-var": "error",
      "prefer-const": "error",
    },
  },
);
