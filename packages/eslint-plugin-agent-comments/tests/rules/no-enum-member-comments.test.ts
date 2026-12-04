import { noEnumMemberComments } from "../../src/rules/no-enum-member-comments.js";
import { ruleTester } from "../rule-tester.js";

ruleTester.run("no-enum-member-comments", noEnumMemberComments, {
  valid: [
    "/** Colours. */\nenum Color { Red }",
    { code: "export enum Color {\n  /** Red. */\n  Red,\n}", options: [{ exclude: ["exported"] }] },
    {
      code: "enum Color {\n  /** Red. */\n  Red,\n}\nexport { Color };",
      options: [{ exclude: ["exported"] }],
    },
  ],
  invalid: [
    {
      code: "enum Color {\n  /** Red. */\n  Red,\n  // Blue.\n  Blue,\n}",
      errors: [
        { messageId: "comment", line: 2 },
        { messageId: "comment", line: 4 },
      ],
    },
    {
      code: "enum Color {\n  /** Red. */\n  Red,\n}\nexport enum Size {\n  /** Small. */\n  Small,\n}",
      options: [{ exclude: ["exported"] }],
      errors: [{ messageId: "comment", line: 2 }],
    },
  ],
});
