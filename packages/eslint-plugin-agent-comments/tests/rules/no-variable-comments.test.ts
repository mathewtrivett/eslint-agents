import { noVariableComments } from "../../src/rules/no-variable-comments.js";
import { ruleTester } from "../rule-tester.js";

ruleTester.run("no-variable-comments", noVariableComments, {
  valid: [
    "const limit = 3;",
    "/** Adds. */\nconst add = () => 1;",
    "function f() {\n  /** Local. */\n  const x = 1;\n  return x;\n}",
    { code: "/** The limit. */\nexport const limit = 3;", options: [{ exclude: ["exported"] }] },
    { code: "/** The count. */\nlet count = 0;", options: [{ exclude: ["let", "var"] }] },
  ],
  invalid: [
    { code: "/** The limit. */\nconst limit = 3;", errors: [{ messageId: "comment" }] },
    { code: "// The limit.\nexport const limit = 3;", errors: [{ messageId: "comment" }] },
    {
      code: "/** Settings. */\nexport const settings = { retries: 3 } as const;",
      errors: [{ messageId: "comment" }],
    },
    {
      code: "/** The limit. */\nconst limit = 3;\n/** The max. */\nexport const max = 5;",
      options: [{ exclude: ["exported"] }],
      errors: [{ messageId: "comment", line: 1 }],
    },
    {
      code: "/** The limit. */\nconst limit = 3;\n/** The count. */\nlet count = 0;",
      options: [{ exclude: ["let", "var"] }],
      errors: [{ messageId: "comment", line: 1 }],
    },
    {
      code: "namespace Config {\n  /** The limit. */\n  export const limit = 3;\n}",
      errors: [{ messageId: "comment", line: 2 }],
    },
  ],
});
