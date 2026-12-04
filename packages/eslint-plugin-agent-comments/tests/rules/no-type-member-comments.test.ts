import { noTypeMemberComments } from "../../src/rules/no-type-member-comments.js";
import { ruleTester } from "../rule-tester.js";

const shape = [
  "interface Shape {",
  "  /** Width. */",
  "  width: number;",
  "  // Draws.",
  "  draw(): void;",
  "  /** Area. */",
  "  get area(): number;",
  "  /** Called. */",
  "  (): void;",
  "  /** Built. */",
  "  new (): Shape;",
  "  /** Extra. */",
  "  [key: string]: unknown;",
  "}",
].join("\n");

ruleTester.run("no-type-member-comments", noTypeMemberComments, {
  valid: [
    "/** A shape. */\ninterface Shape { width: number }",
    {
      code: "export interface Shape {\n  /** Width. */\n  width: number;\n}",
      options: [{ ignores: ["exported"] }],
    },
    {
      code: "interface Shape {\n  /** Width. */\n  width: number;\n}\nexport type { Shape };",
      options: [{ ignores: ["exported"] }],
    },
    {
      code: "export function f(a: {\n  /** X. */\n  x: number;\n}) {}",
      options: [{ ignores: ["exported"] }],
    },
    {
      code: "export function f() {\n  const a: {\n    /** X. */\n    x: number;\n  } = { x: 1 };\n  return a;\n}",
      options: [{ ignores: ["!exported"] }],
    },
    {
      code: "function f(a: {\n  /** X. */\n  x: number;\n}) {}\nexport { f };",
      options: [{ ignores: ["exported"] }],
    },
    {
      code: "export const read = (options: {\n  /** Retries. */\n  retries: number;\n}) => options;",
      options: [{ ignores: ["exported"] }],
    },
  ],
  invalid: [
    {
      code: shape,
      errors: [2, 4, 6, 8, 10, 12].map((line) => ({ messageId: "comment" as const, line })),
    },
    {
      code: shape,
      options: [{ ignores: ["property", "set", "call", "construct", "index"] }],
      errors: [4, 6].map((line) => ({ messageId: "comment" as const, line })),
    },
    {
      code: "type Point = {\n  /** X. */\n  x: number;\n};",
      errors: [{ messageId: "comment", line: 2 }],
    },
    {
      code: "export function f(a: {\n  /** X. */\n  x: number;\n}) {}",
      errors: [{ messageId: "comment", line: 2 }],
    },
    {
      code: "function f(a: {\n  /** X. */\n  x: number;\n}) {}",
      options: [{ ignores: ["exported"] }],
      errors: [{ messageId: "comment", line: 2 }],
    },
    {
      code: "export function f() {\n  const a: {\n    /** X. */\n    x: number;\n  } = { x: 1 };\n  return a;\n}",
      options: [{ ignores: ["exported"] }],
      errors: [{ messageId: "comment", line: 3 }],
    },
    {
      code: "interface Shape {\n  /** Width. */\n  width: number;\n}\nexport interface Size {\n  /** Height. */\n  height: number;\n}",
      options: [{ ignores: ["exported"] }],
      errors: [{ messageId: "comment", line: 2 }],
    },
    {
      code: "export type Options = {\n  nested: {\n    /** Depth. */\n    depth: number;\n  };\n};",
      options: [{ ignores: ["!exported"] }],
      errors: [{ messageId: "comment", line: 3 }],
    },
  ],
});
