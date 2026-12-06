import { noTypeComments } from "../../src/rules/no-type-comments.js";
import { ruleTester } from "eslint-agents-kit/testing";

ruleTester.run("no-type-comments", noTypeComments, {
  valid: [
    "type Size = number;\ninterface Shape { width: number }",
    "interface Shape {\n  /** Width. */\n  width: number;\n}",
    { code: "/** A size. */\nexport type Size = number;", options: [{ ignores: ["exported"] }] },
    { code: "/** A shape. */\ninterface Shape {}", options: [{ ignores: ["!exported"] }] },
    { code: "/** A shape. */\ninterface Shape {}", options: [{ ignores: ["interface"] }] },
  ],
  invalid: [
    {
      code: "/** A size. */\nexport type Size = number;",
      errors: [
        {
          messageId: "comment",
          suggestions: [{ messageId: "remove", output: "export type Size = number;" }],
        },
      ],
    },
    {
      code: "// A size.\ntype Size = number;",
      errors: [
        {
          messageId: "comment",
          suggestions: [{ messageId: "remove", output: "type Size = number;" }],
        },
      ],
    },
    {
      code: "/** A shape. */\nexport interface Shape {}",
      errors: [
        {
          messageId: "comment",
          suggestions: [{ messageId: "remove", output: "export interface Shape {}" }],
        },
      ],
    },
    {
      code: "// A shape.\ninterface Shape {}",
      errors: [
        {
          messageId: "comment",
          suggestions: [{ messageId: "remove", output: "interface Shape {}" }],
        },
      ],
    },
    {
      code: "/** A shape. */\ninterface Shape {}\nexport { Shape };",
      options: [{ ignores: ["!exported"] }],
      errors: [
        {
          messageId: "comment",
          suggestions: [{ messageId: "remove", output: "interface Shape {}\nexport { Shape };" }],
        },
      ],
    },
    {
      code: "/** A size. */\ntype Size = number;\n/** A shape. */\ninterface Shape {}",
      options: [{ ignores: ["typeAlias"] }],
      errors: [
        {
          messageId: "comment",
          line: 3,
          suggestions: [
            {
              messageId: "remove",
              output: "/** A size. */\ntype Size = number;\ninterface Shape {}",
            },
          ],
        },
      ],
    },
  ],
});
