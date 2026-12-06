import { noTypeMemberComments } from "../../src/rules/no-type-member-comments.js";
import { ruleTester } from "eslint-agents-kit/testing";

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
      errors: [
        {
          messageId: "comment",
          line: 2,
          suggestions: [
            {
              messageId: "remove",
              output:
                "interface Shape {\n  width: number;\n  // Draws.\n  draw(): void;\n  /** Area. */\n  get area(): number;\n  /** Called. */\n  (): void;\n  /** Built. */\n  new (): Shape;\n  /** Extra. */\n  [key: string]: unknown;\n}",
            },
          ],
        },
        {
          messageId: "comment",
          line: 4,
          suggestions: [
            {
              messageId: "remove",
              output:
                "interface Shape {\n  /** Width. */\n  width: number;\n  draw(): void;\n  /** Area. */\n  get area(): number;\n  /** Called. */\n  (): void;\n  /** Built. */\n  new (): Shape;\n  /** Extra. */\n  [key: string]: unknown;\n}",
            },
          ],
        },
        {
          messageId: "comment",
          line: 6,
          suggestions: [
            {
              messageId: "remove",
              output:
                "interface Shape {\n  /** Width. */\n  width: number;\n  // Draws.\n  draw(): void;\n  get area(): number;\n  /** Called. */\n  (): void;\n  /** Built. */\n  new (): Shape;\n  /** Extra. */\n  [key: string]: unknown;\n}",
            },
          ],
        },
        {
          messageId: "comment",
          line: 8,
          suggestions: [
            {
              messageId: "remove",
              output:
                "interface Shape {\n  /** Width. */\n  width: number;\n  // Draws.\n  draw(): void;\n  /** Area. */\n  get area(): number;\n  (): void;\n  /** Built. */\n  new (): Shape;\n  /** Extra. */\n  [key: string]: unknown;\n}",
            },
          ],
        },
        {
          messageId: "comment",
          line: 10,
          suggestions: [
            {
              messageId: "remove",
              output:
                "interface Shape {\n  /** Width. */\n  width: number;\n  // Draws.\n  draw(): void;\n  /** Area. */\n  get area(): number;\n  /** Called. */\n  (): void;\n  new (): Shape;\n  /** Extra. */\n  [key: string]: unknown;\n}",
            },
          ],
        },
        {
          messageId: "comment",
          line: 12,
          suggestions: [
            {
              messageId: "remove",
              output:
                "interface Shape {\n  /** Width. */\n  width: number;\n  // Draws.\n  draw(): void;\n  /** Area. */\n  get area(): number;\n  /** Called. */\n  (): void;\n  /** Built. */\n  new (): Shape;\n  [key: string]: unknown;\n}",
            },
          ],
        },
      ],
    },
    {
      code: shape,
      options: [{ ignores: ["property", "set", "call", "construct", "index"] }],
      errors: [
        {
          messageId: "comment",
          line: 4,
          suggestions: [
            {
              messageId: "remove",
              output:
                "interface Shape {\n  /** Width. */\n  width: number;\n  draw(): void;\n  /** Area. */\n  get area(): number;\n  /** Called. */\n  (): void;\n  /** Built. */\n  new (): Shape;\n  /** Extra. */\n  [key: string]: unknown;\n}",
            },
          ],
        },
        {
          messageId: "comment",
          line: 6,
          suggestions: [
            {
              messageId: "remove",
              output:
                "interface Shape {\n  /** Width. */\n  width: number;\n  // Draws.\n  draw(): void;\n  get area(): number;\n  /** Called. */\n  (): void;\n  /** Built. */\n  new (): Shape;\n  /** Extra. */\n  [key: string]: unknown;\n}",
            },
          ],
        },
      ],
    },
    {
      code: "type Point = {\n  /** X. */\n  x: number;\n};",
      errors: [
        {
          messageId: "comment",
          line: 2,
          suggestions: [{ messageId: "remove", output: "type Point = {\n  x: number;\n};" }],
        },
      ],
    },
    {
      code: "export function f(a: {\n  /** X. */\n  x: number;\n}) {}",
      errors: [
        {
          messageId: "comment",
          line: 2,
          suggestions: [
            { messageId: "remove", output: "export function f(a: {\n  x: number;\n}) {}" },
          ],
        },
      ],
    },
    {
      code: "function f(a: {\n  /** X. */\n  x: number;\n}) {}",
      options: [{ ignores: ["exported"] }],
      errors: [
        {
          messageId: "comment",
          line: 2,
          suggestions: [{ messageId: "remove", output: "function f(a: {\n  x: number;\n}) {}" }],
        },
      ],
    },
    {
      code: "export function f() {\n  const a: {\n    /** X. */\n    x: number;\n  } = { x: 1 };\n  return a;\n}",
      options: [{ ignores: ["exported"] }],
      errors: [
        {
          messageId: "comment",
          line: 3,
          suggestions: [
            {
              messageId: "remove",
              output:
                "export function f() {\n  const a: {\n    x: number;\n  } = { x: 1 };\n  return a;\n}",
            },
          ],
        },
      ],
    },
    {
      code: "interface Shape {\n  /** Width. */\n  width: number;\n}\nexport interface Size {\n  /** Height. */\n  height: number;\n}",
      options: [{ ignores: ["exported"] }],
      errors: [
        {
          messageId: "comment",
          line: 2,
          suggestions: [
            {
              messageId: "remove",
              output:
                "interface Shape {\n  width: number;\n}\nexport interface Size {\n  /** Height. */\n  height: number;\n}",
            },
          ],
        },
      ],
    },
    {
      code: "export type Options = {\n  nested: {\n    /** Depth. */\n    depth: number;\n  };\n};",
      options: [{ ignores: ["!exported"] }],
      errors: [
        {
          messageId: "comment",
          line: 3,
          suggestions: [
            {
              messageId: "remove",
              output: "export type Options = {\n  nested: {\n    depth: number;\n  };\n};",
            },
          ],
        },
      ],
    },
  ],
});
