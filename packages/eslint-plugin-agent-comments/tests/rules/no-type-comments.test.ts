import { noTypeComments } from "../../src/rules/no-type-comments.js";
import { ruleTester } from "../rule-tester.js";

ruleTester.run("no-type-comments", noTypeComments, {
  valid: [
    "type Size = number;\ninterface Shape { width: number }",
    "interface Shape {\n  /** Width. */\n  width: number;\n}",
    { code: "/** A size. */\nexport type Size = number;", options: [{ exclude: ["exported"] }] },
    { code: "/** A shape. */\ninterface Shape {}", options: [{ exclude: ["notExported"] }] },
    { code: "/** A shape. */\ninterface Shape {}", options: [{ exclude: ["interface"] }] },
  ],
  invalid: [
    { code: "/** A size. */\nexport type Size = number;", errors: [{ messageId: "comment" }] },
    { code: "// A size.\ntype Size = number;", errors: [{ messageId: "comment" }] },
    { code: "/** A shape. */\nexport interface Shape {}", errors: [{ messageId: "comment" }] },
    { code: "// A shape.\ninterface Shape {}", errors: [{ messageId: "comment" }] },
    {
      code: "/** A shape. */\ninterface Shape {}\nexport { Shape };",
      options: [{ exclude: ["notExported"] }],
      errors: [{ messageId: "comment" }],
    },
    {
      code: "/** A size. */\ntype Size = number;\n/** A shape. */\ninterface Shape {}",
      options: [{ exclude: ["typeAlias"] }],
      errors: [{ messageId: "comment", line: 3 }],
    },
  ],
});
