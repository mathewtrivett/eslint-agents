import { noTypeMemberComments } from "../../src/rules/no-type-member-comments.js";
import { ruleTester } from "../rule-tester.js";

ruleTester.run("no-type-member-comments", noTypeMemberComments, {
  valid: ["/** A shape. */\ninterface Shape { width: number }"],
  invalid: [
    {
      code: [
        "interface Shape {",
        "  /** Width. */",
        "  width: number;",
        "  // Draws.",
        "  draw(): void;",
        "  /** Called. */",
        "  (): void;",
        "  /** Built. */",
        "  new (): Shape;",
        "  /** Extra. */",
        "  [key: string]: unknown;",
        "}",
      ].join("\n"),
      errors: [2, 4, 6, 8, 10].map((line) => ({ messageId: "comment" as const, line })),
    },
    {
      code: "type Point = {\n  /** X. */\n  x: number;\n};",
      errors: [{ messageId: "comment", line: 2 }],
    },
  ],
});
