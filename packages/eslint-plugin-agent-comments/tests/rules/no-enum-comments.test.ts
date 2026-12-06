import { noEnumComments } from "../../src/rules/no-enum-comments.js";
import { ruleTester } from "eslint-agents-kit/testing";

ruleTester.run("no-enum-comments", noEnumComments, {
  valid: [
    "enum Color { Red }",
    "enum Color {\n  /** Red. */\n  Red,\n}",
    { code: "/** Colours. */\nexport enum Color { Red }", options: [{ ignores: ["exported"] }] },
  ],
  invalid: [
    {
      code: "/** Colours. */\nenum Color { Red }",
      errors: [
        {
          messageId: "comment",
          suggestions: [{ messageId: "remove", output: "enum Color { Red }" }],
        },
      ],
    },
    {
      code: "// Colours.\nexport const enum Color { Red }",
      errors: [
        {
          messageId: "comment",
          suggestions: [{ messageId: "remove", output: "export const enum Color { Red }" }],
        },
      ],
    },
  ],
});
