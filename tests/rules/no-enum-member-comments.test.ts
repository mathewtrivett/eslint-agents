import { noEnumMemberComments } from "../../src/rules/no-enum-member-comments.js";
import { ruleTester } from "../rule-tester.js";

ruleTester.run("no-enum-member-comments", noEnumMemberComments, {
  valid: ["/** Colours. */\nenum Color { Red }"],
  invalid: [
    {
      code: "enum Color {\n  /** Red. */\n  Red,\n  // Blue.\n  Blue,\n}",
      errors: [
        { messageId: "comment", line: 2 },
        { messageId: "comment", line: 4 },
      ],
    },
  ],
});
