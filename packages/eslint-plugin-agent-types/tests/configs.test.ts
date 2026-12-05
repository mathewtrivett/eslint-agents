import tsParser from "@typescript-eslint/parser";
import { ESLint as ESLint10 } from "eslint";
import { ESLint as ESLint9 } from "eslint-v9";
import { describe, expect, it } from "vitest";

import agentTypes from "../src/index.js";

const code = [
  "export interface Point {",
  "  x: number;",
  "  y: number;",
  "}",
  "",
  "export function move(point: Point, by: { x: number; y: number }): Point {",
  "  return { x: point.x + by.x, y: point.y + by.y };",
  "}",
].join("\n");

const versions = [
  { version: 9, ESLint: ESLint9 },
  { version: 10, ESLint: ESLint10 },
];

describe("configs", () => {
  for (const { version, ESLint } of versions) {
    it(`recommended reports inline object types in ESLint ${version}`, async () => {
      const eslint = new ESLint({
        overrideConfigFile: true,
        overrideConfig: [
          { files: ["**/*.ts"], languageOptions: { parser: tsParser } },
          agentTypes.configs.recommended,
        ],
      });
      const [result] = await eslint.lintText(code, { filePath: "src/fixture.ts" });
      expect(result?.messages.map(({ ruleId, line }) => ({ ruleId, line }))).toEqual([
        { ruleId: "agent-types/no-inline-object-types", line: 6 },
      ]);
    });
  }
});
