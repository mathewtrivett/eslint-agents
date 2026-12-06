import { noEnumMemberComments } from "../../src/rules/no-enum-member-comments.js";
import { ruleTester } from "eslint-agents-kit/testing";

ruleTester.run("no-enum-member-comments", noEnumMemberComments, {
  valid: [
    "/** Colours. */\nenum Color { Red }",
    { code: "export enum Color {\n  /** Red. */\n  Red,\n}", options: [{ ignores: ["exported"] }] },
    {
      code: "enum Color {\n  /** Red. */\n  Red,\n}\nexport { Color };",
      options: [{ ignores: ["exported"] }],
    },
  ],
  invalid: [
    {
      code: "enum Color {\n  /** Red. */\n  Red,\n  // Blue.\n  Blue,\n}",
      errors: [
        {
          messageId: "comment",
          line: 2,
          suggestions: [
            { messageId: "remove", output: "enum Color {\n  Red,\n  // Blue.\n  Blue,\n}" },
          ],
        },
        {
          messageId: "comment",
          line: 4,
          suggestions: [
            { messageId: "remove", output: "enum Color {\n  /** Red. */\n  Red,\n  Blue,\n}" },
          ],
        },
      ],
    },
    {
      code: "enum Color {\n  /** Red. */\n  Red,\n}\nexport enum Size {\n  /** Small. */\n  Small,\n}",
      options: [{ ignores: ["exported"] }],
      errors: [
        {
          messageId: "comment",
          line: 2,
          suggestions: [
            {
              messageId: "remove",
              output: "enum Color {\n  Red,\n}\nexport enum Size {\n  /** Small. */\n  Small,\n}",
            },
          ],
        },
      ],
    },
  ],
});
