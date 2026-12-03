import { RuleTester } from "@typescript-eslint/rule-tester";
import { afterAll, describe, it } from "vitest";

RuleTester.afterAll = afterAll;
RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;

/** A rule tester that parses TypeScript, runs under Vitest, and allows directives for rules not under test. */
export const ruleTester = new RuleTester({
  linterOptions: { reportUnusedDisableDirectives: "off" },
});
