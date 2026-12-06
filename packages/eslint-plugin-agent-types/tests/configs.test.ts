import { eslintVersions, lintTypeScript } from "eslint-agents-kit/testing";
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

describe("configs", () => {
  it.each(eslintVersions)(
    "recommended reports inline object types in ESLint $version",
    async ({ ESLint }) => {
      const messages = await lintTypeScript(ESLint, [agentTypes.configs.recommended], code);
      expect(messages.map(({ ruleId, line }) => ({ ruleId, line }))).toStrictEqual([
        { ruleId: "agent-types/no-inline-object-types", line: 6 },
      ]);
    },
  );
});
