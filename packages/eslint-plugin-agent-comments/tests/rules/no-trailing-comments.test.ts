import { noTrailingComments } from "../../src/rules/no-trailing-comments.js";
import { ruleTester } from "../rule-tester.js";

ruleTester.run("no-trailing-comments", noTrailingComments, {
  valid: [
    "const a = 1;\n// on its own line\nconst b = 2;",
    "const a = 1; // eslint-disable-line no-console",
    "const a = /* @__PURE__ */ make();",
    "/** Doc. */ export function f() {}",
    { code: "const a = 1; // seconds", options: [{ commentTypes: ["block", "jsdoc"] }] },
  ],
  invalid: [
    {
      code: "const a = 1; // seconds",
      options: [{ message: "Name the unit in the variable." }],
      errors: [{ messageId: "custom", data: { message: "Name the unit in the variable." } }],
    },
    { code: "const timeout = 30; // seconds", errors: [{ messageId: "comment" }] },
    { code: "call(/* retries */ 3);", errors: [{ messageId: "comment" }] },
    {
      code: "const a = 1; // about a\nconst b = 2;",
      errors: [{ messageId: "comment", line: 1 }],
    },
  ],
});
