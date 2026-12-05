import type { ESLint as ESLint10, Linter as Linter10 } from "eslint";
import type { ESLint as ESLint9, Linter as Linter9 } from "eslint-v9";
import { describe, expectTypeOf, it } from "vitest";

import agentTypes from "../src/index.js";

describe("plugin types", () => {
  it("is a plugin in ESLint 9's types", () => {
    expectTypeOf(agentTypes).toExtend<ESLint9.Plugin>();
    expectTypeOf({ plugins: { "agent-types": agentTypes } }).toExtend<Linter9.Config>();
    expectTypeOf(agentTypes.configs.recommended).toExtend<Linter9.Config>();
  });

  it("is a plugin in ESLint 10's types", () => {
    expectTypeOf(agentTypes).toExtend<ESLint10.Plugin>();
    expectTypeOf({ plugins: { "agent-types": agentTypes } }).toExtend<Linter10.Config>();
    expectTypeOf(agentTypes.configs.recommended).toExtend<Linter10.Config>();
  });
});
