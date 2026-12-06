import type { Linter as Linter10 } from "eslint";
import type { Linter as Linter9 } from "eslint-v9";
import { describe, expectTypeOf, it } from "vitest";

import agents from "../src/index.js";

describe("preset types", () => {
  it("are config arrays in ESLint 9's types", () => {
    expectTypeOf(agents.recommended).toExtend<Linter9.Config[]>();
    expectTypeOf(agents.strict).toExtend<Linter9.Config[]>();
  });

  it("are config arrays in ESLint 10's types", () => {
    expectTypeOf(agents.recommended).toExtend<Linter10.Config[]>();
    expectTypeOf(agents.strict).toExtend<Linter10.Config[]>();
  });
});
