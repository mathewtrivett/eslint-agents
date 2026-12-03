import { noTrailingComments } from "../../src/rules/no-trailing-comments.js";
import { ruleTester } from "../rule-tester.js";

ruleTester.run("no-trailing-comments", noTrailingComments, {
  valid: [
    "const a = 1;\n// on its own line\nconst b = 2;",
    "const a = 1; // eslint-disable-line no-console",
    "const a = /* @__PURE__ */ make();",
    "/** Shape. */\nexport interface Shape { /** Width. */ width: number }",
    {
      code: "const a = 1; // seconds",
      options: [{ commentTypes: ["block", "jsdoc"] }],
    },
  ],
  invalid: [
    {
      code: "const timeout = 30; // seconds",
      errors: [{ messageId: "trailing" }],
    },
    {
      code: "call(/* retries */ 3);",
      errors: [{ messageId: "trailing" }],
    },
    {
      code: "function f() {\n  return 1; // the answer\n}",
      errors: [{ messageId: "trailing" }],
    },
  ],
});
