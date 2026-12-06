import { noStatementComments } from "../../src/rules/no-statement-comments.js";
import { ruleTester } from "eslint-agents-kit/testing";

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
      code: "foo();\n\n// c\n",
      output: "foo();\n",
      errors: [
        { messageId: "comment", suggestions: [{ messageId: "remove", output: "foo();\n" }] },
      ],
    },
    {
      code: "foo();\r\n\r\n// c\r\n",
      output: "foo();\r\n",
      errors: [
        { messageId: "comment", suggestions: [{ messageId: "remove", output: "foo();\r\n" }] },
      ],
    },
    {
      code: "try {\n  g();\n} catch {\n  // ignore\n}",
      output: null,
      errors: [
        {
          messageId: "comment",
          line: 4,
          suggestions: [{ messageId: "remove", output: "try {\n  g();\n} catch {\n}" }],
        },
      ],
    },
    {
      code: "function f(x) {\n  if (x) {\n    // nothing yet\n  }\n}",
      output: null,
      errors: [
        {
          messageId: "comment",
          line: 3,
          suggestions: [{ messageId: "remove", output: "function f(x) {\n  if (x) {\n  }\n}" }],
        },
      ],
    },
    {
      code: "function f() {\n  const o = {\n    // none\n  };\n  return o;\n}",
      output: null,
      errors: [
        {
          messageId: "comment",
          line: 3,
          suggestions: [
            { messageId: "remove", output: "function f() {\n  const o = {\n  };\n  return o;\n}" },
          ],
        },
      ],
    },
    {
      code: "function f() {\n  return [\n    // none\n  ];\n}",
      output: null,
      errors: [
        {
          messageId: "comment",
          line: 3,
          suggestions: [{ messageId: "remove", output: "function f() {\n  return [\n  ];\n}" }],
        },
      ],
    },
    {
      code: "function f() {}\nconst g = () => {\n  // later\n};",
      output: null,
      errors: [
        {
          messageId: "comment",
          line: 3,
          suggestions: [{ messageId: "remove", output: "function f() {}\nconst g = () => {\n};" }],
        },
      ],
    },
    {
      code: 'export function f() {\n  // @ts-expect-error legacy\n  // narration\n  /* more */\n  const n: number = "s";\n  return n;\n}',
      output: null,
      errors: [
        { messageId: "comment", line: 3, suggestions: [] },
        { messageId: "comment", line: 4, suggestions: [] },
      ],
    },
    {
      code: "function f() {\n  // eslint-disable-next-line no-console\n\n  // why\n  console.log(1);\n}",
      output: null,
      errors: [{ messageId: "comment", line: 4, suggestions: [] }],
    },
    {
      code: "function f() {\n  /* istanbul ignore next */\n  // why\n\n  // more\n  g();\n}",
      output: null,
      errors: [
        { messageId: "comment", line: 3, suggestions: [] },
        { messageId: "comment", line: 5, suggestions: [] },
      ],
    },
    {
      code: "function f() {\n  // @ts-expect-error legacy\n  g();\n  // why\n  h();\n}",
      output: "function f() {\n  // @ts-expect-error legacy\n  g();\n  h();\n}",
      errors: [
        {
          messageId: "comment",
          line: 4,
          suggestions: [
            {
              messageId: "remove",
              output: "function f() {\n  // @ts-expect-error legacy\n  g();\n  h();\n}",
            },
          ],
        },
      ],
    },
    {
      code: "function f() {\n  /** @type {number} */\n  let n = 1;\n  return n;\n}",
      output: null,
      errors: [
        {
          messageId: "comment",
          line: 2,
          suggestions: [
            { messageId: "remove", output: "function f() {\n  let n = 1;\n  return n;\n}" },
          ],
        },
      ],
    },
    {
      code: "function f() {\n  /* eslint-disable no-console */\n  // why\n  console.log(1);\n}",
      output: "function f() {\n  /* eslint-disable no-console */\n  console.log(1);\n}",
      errors: [
        {
          messageId: "comment",
          line: 3,
          suggestions: [
            {
              messageId: "remove",
              output: "function f() {\n  /* eslint-disable no-console */\n  console.log(1);\n}",
            },
          ],
        },
      ],
    },
    {
      code: "function f() {\n  // keep-next\n  // why\n  g();\n}",
      output: null,
      settings: { "agent-comments": { directives: ["keep-next"] } },
      errors: [{ messageId: "comment", line: 3, suggestions: [] }],
    },
    {
      code: "function f() {\n  const a = 1;\n  // add one\n  return a + 1;\n}",
      output: "function f() {\n  const a = 1;\n  return a + 1;\n}",
      errors: [
        {
          messageId: "comment",
          line: 3,
          suggestions: [
            { messageId: "remove", output: "function f() {\n  const a = 1;\n  return a + 1;\n}" },
          ],
        },
      ],
    },
    {
      code: "function f() {\n  /*\n   * add one\n   */\n  return 1;\n}",
      output: "function f() {\n  return 1;\n}",
      errors: [
        {
          messageId: "comment",
          line: 2,
          suggestions: [{ messageId: "remove", output: "function f() {\n  return 1;\n}" }],
        },
      ],
    },
    {
      code: "function f() {\n  // first\n\n  return 1;\n}",
      output: "function f() {\n  return 1;\n}",
      errors: [
        {
          messageId: "comment",
          line: 2,
          suggestions: [{ messageId: "remove", output: "function f() {\n  return 1;\n}" }],
        },
      ],
    },
    {
      code: "function f() {\n  const a = 1;\n\n  // last\n}",
      output: "function f() {\n  const a = 1;\n}",
      errors: [
        {
          messageId: "comment",
          line: 4,
          suggestions: [{ messageId: "remove", output: "function f() {\n  const a = 1;\n}" }],
        },
      ],
    },
    {
      code: "function f() {\n  // one\n  // two\n  return 1;\n}",
      output: ["function f() {\n  // two\n  return 1;\n}", "function f() {\n  return 1;\n}"],
      errors: [
        {
          messageId: "comment",
          line: 2,
          suggestions: [
            { messageId: "remove", output: "function f() {\n  // two\n  return 1;\n}" },
          ],
        },
        {
          messageId: "comment",
          line: 3,
          suggestions: [
            { messageId: "remove", output: "function f() {\n  // one\n  return 1;\n}" },
          ],
        },
      ],
    },
    {
      code: "function f() {\n  // eslint-disable-next-line no-console\n  // why\n  console.log(1);\n}",
      output: null,
      errors: [{ messageId: "comment", line: 3, suggestions: [] }],
    },
    {
      code: "function f() {\n  // add one\n  return 1 + 1;\n}",
      output: "function f() {\n  return 1 + 1;\n}",
      errors: [
        {
          messageId: "comment",
          line: 2,
          suggestions: [{ messageId: "remove", output: "function f() {\n  return 1 + 1;\n}" }],
        },
      ],
    },
    {
      code: "const a = 1;\n\n// ---- helpers ----\n\nconst b = 2;",
      output: "const a = 1;\n\nconst b = 2;",
      errors: [
        {
          messageId: "comment",
          line: 3,
          suggestions: [{ messageId: "remove", output: "const a = 1;\n\nconst b = 2;" }],
        },
      ],
    },
    {
      code: "export function f() {\n  /** A local value. */\n  const x = 1;\n  return x;\n}",
      errors: [
        {
          messageId: "comment",
          line: 2,
          suggestions: [
            {
              messageId: "remove",
              output: "export function f() {\n  const x = 1;\n  return x;\n}",
            },
          ],
        },
      ],
    },
    {
      code: "const a = 1;\nif (a) {\n  // never\n}",
      output: null,
      errors: [
        {
          messageId: "comment",
          line: 3,
          suggestions: [{ messageId: "remove", output: "const a = 1;\nif (a) {\n}" }],
        },
      ],
    },
  ],
});
