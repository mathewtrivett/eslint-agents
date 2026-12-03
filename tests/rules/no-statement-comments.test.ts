import { noStatementComments } from "../../src/rules/no-statement-comments.js";
import { ruleTester } from "../rule-tester.js";

ruleTester.run("no-statement-comments", noStatementComments, {
  valid: [
    "const a = 1;\n/** Adds. */\nfunction add() {}",
    "const a = 1;\n// Adds.\nexport function add() {}",
    "const a = 1;\n/** A limit. */\nconst limit = 3;",
    "function f() {\n  // eslint-disable-next-line no-console\n  console.log(1);\n}",
    "function f() {\n  // @ts-expect-error testing\n  g(1);\n}",
    "const a = 1; // trailing belongs to another rule",
    {
      code: "const a = 1;\nfunction f() {\n  // narration\n  return 1;\n}",
      options: [{ commentTypes: ["block", "jsdoc"] }],
    },
  ],
  invalid: [
    {
      code: "function f() {\n  // add one\n  return 1 + 1;\n}",
      errors: [{ messageId: "comment", line: 2 }],
    },
    {
      code: "const a = 1;\n\n// ---- helpers ----\n\nconst b = 2;",
      errors: [{ messageId: "comment", line: 3 }],
    },
    {
      code: "export function f() {\n  /** A local value. */\n  const x = 1;\n  return x;\n}",
      errors: [{ messageId: "comment", line: 2 }],
    },
    {
      code: "const a = 1;\nif (a) {\n  // never\n}",
      errors: [{ messageId: "comment", line: 3 }],
    },
  ],
});
