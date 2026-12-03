import { noTypeComments } from "../../src/rules/no-type-comments.js";
import { ruleTester } from "../rule-tester.js";

ruleTester.run("no-type-comments", noTypeComments, {
  valid: [
    "type Size = number;",
    "/** A shape. */\ninterface Shape {}",
    { code: "/** A size. */\nexport type Size = number;", options: [{ exported: false }] },
  ],
  invalid: [
    { code: "/** A size. */\nexport type Size = number;", errors: [{ messageId: "comment" }] },
    { code: "// A size.\ntype Size = number;", errors: [{ messageId: "comment" }] },
  ],
});
