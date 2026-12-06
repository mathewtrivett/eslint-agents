import { noVariableComments } from "../../src/rules/no-variable-comments.js";
import { ruleTester } from "eslint-agents-kit/testing";

ruleTester.run("no-variable-comments", noVariableComments, {
  valid: [
    "const limit = 3;",
    "/** Adds. */\nconst add = () => 1;",
    "function f() {\n  /** Local. */\n  const x = 1;\n  return x;\n}",
    { code: "/** The limit. */\nexport const limit = 3;", options: [{ ignores: ["exported"] }] },
    { code: "/** The count. */\nlet count = 0;", options: [{ ignores: ["!const"] }] },
  ],
  invalid: [
    {
      code: "/** The limit. */\nconst limit = 3;",
      errors: [
        {
          messageId: "comment",
          suggestions: [{ messageId: "remove", output: "const limit = 3;" }],
        },
      ],
    },
    {
      code: "// The limit.\nexport const limit = 3;",
      errors: [
        {
          messageId: "comment",
          suggestions: [{ messageId: "remove", output: "export const limit = 3;" }],
        },
      ],
    },
    {
      code: "/** Settings. */\nexport const settings = { retries: 3 } as const;",
      errors: [
        {
          messageId: "comment",
          suggestions: [
            { messageId: "remove", output: "export const settings = { retries: 3 } as const;" },
          ],
        },
      ],
    },
    {
      code: "/** The limit. */\nconst limit = 3;\n/** The max. */\nexport const max = 5;",
      options: [{ ignores: ["exported"] }],
      errors: [
        {
          messageId: "comment",
          line: 1,
          suggestions: [
            {
              messageId: "remove",
              output: "const limit = 3;\n/** The max. */\nexport const max = 5;",
            },
          ],
        },
      ],
    },
    {
      code: "/** The limit. */\nconst limit = 3;\n/** The count. */\nlet count = 0;",
      options: [{ ignores: ["!const"] }],
      errors: [
        {
          messageId: "comment",
          line: 1,
          suggestions: [
            { messageId: "remove", output: "const limit = 3;\n/** The count. */\nlet count = 0;" },
          ],
        },
      ],
    },
    {
      code: "namespace Config {\n  /** The limit. */\n  export const limit = 3;\n}",
      errors: [
        {
          messageId: "comment",
          line: 2,
          suggestions: [
            { messageId: "remove", output: "namespace Config {\n  export const limit = 3;\n}" },
          ],
        },
      ],
    },
  ],
});
