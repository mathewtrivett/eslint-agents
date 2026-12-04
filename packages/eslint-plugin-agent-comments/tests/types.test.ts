import type { ESLint as ESLint10, Linter as Linter10 } from "eslint";
import type { ESLint as ESLint9, Linter as Linter9 } from "eslint-v9";
import { describe, expectTypeOf, it } from "vitest";

import agentComments from "../src/index.js";

describe("plugin types", () => {
  it("is a plugin in ESLint 9's types", () => {
    expectTypeOf(agentComments).toExtend<ESLint9.Plugin>();
    expectTypeOf({ plugins: { "agent-comments": agentComments } }).toExtend<Linter9.Config>();
    expectTypeOf(agentComments.configs.recommended).toExtend<Linter9.Config>();
    expectTypeOf(agentComments.configs.strict).toExtend<Linter9.Config>();
  });

  it("is a plugin in ESLint 10's types", () => {
    expectTypeOf(agentComments).toExtend<ESLint10.Plugin>();
    expectTypeOf({ plugins: { "agent-comments": agentComments } }).toExtend<Linter10.Config>();
    expectTypeOf(agentComments.configs.recommended).toExtend<Linter10.Config>();
    expectTypeOf(agentComments.configs.strict).toExtend<Linter10.Config>();
  });
});
