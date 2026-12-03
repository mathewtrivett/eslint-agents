import { noInterfaceComments } from "../../src/rules/no-interface-comments.js";
import { ruleTester } from "../rule-tester.js";

ruleTester.run("no-interface-comments", noInterfaceComments, {
  valid: [
    "interface Shape { width: number }",
    "interface Shape {\n  /** Width. */\n  width: number;\n}",
    { code: "/** A shape. */\ninterface Shape {}", options: [{ exported: true }] },
  ],
  invalid: [
    { code: "/** A shape. */\nexport interface Shape {}", errors: [{ messageId: "comment" }] },
    { code: "// A shape.\ninterface Shape {}", errors: [{ messageId: "comment" }] },
  ],
});
