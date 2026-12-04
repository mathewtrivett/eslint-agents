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
      code: "function f() {\n  return 30; // seconds\n}",
      options: [{ fix: true }],
      output: "function f() {\n  return 30;\n}",
      errors: [
        {
          messageId: "comment",
          suggestions: [{ messageId: "remove", output: "function f() {\n  return 30;\n}" }],
        },
      ],
    },
    {
      code: "const a = 1; /* seconds */",
      options: [{ fix: true }],
      output: "const a = 1;",
      errors: [
        { messageId: "comment", suggestions: [{ messageId: "remove", output: "const a = 1;" }] },
      ],
    },
    {
      code: "call(/* retries */ 3);",
      options: [{ fix: true }],
      output: "call(3);",
      errors: [
        { messageId: "comment", suggestions: [{ messageId: "remove", output: "call(3);" }] },
      ],
    },
    {
      code: "const a = 1; // seconds",
      options: [{ message: "Name the unit in the variable." }],
      errors: [
        {
          messageId: "custom",
          data: { message: "Name the unit in the variable." },
          suggestions: [{ messageId: "remove", output: "const a = 1;" }],
        },
      ],
    },
    {
      code: "const timeout = 30; // seconds",
      errors: [
        {
          messageId: "comment",
          suggestions: [{ messageId: "remove", output: "const timeout = 30;" }],
        },
      ],
    },
    {
      code: "call(/* retries */ 3);",
      errors: [
        { messageId: "comment", suggestions: [{ messageId: "remove", output: "call(3);" }] },
      ],
    },
    {
      code: "const a = 1; // about a\nconst b = 2;",
      errors: [
        {
          messageId: "comment",
          line: 1,
          suggestions: [{ messageId: "remove", output: "const a = 1;\nconst b = 2;" }],
        },
      ],
    },
  ],
});
