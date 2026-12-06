import { noFunctionComments } from "../../src/rules/no-function-comments.js";
import { ruleTester } from "eslint-agents-kit/testing";

ruleTester.run("no-function-comments", noFunctionComments, {
  valid: [
    "function add() {}",
    "const a = 1;\n// a divider\n\nfunction add() {}",
    { code: "/** Adds. */\nexport function add() {}", options: [{ ignores: ["exported"] }] },
    {
      code: "/** Adds. */\nfunction add() {}\nexport { add };",
      options: [{ ignores: ["exported"] }],
    },
    {
      code: "/** Adds. */\nfunction add() {}\nexport default add;",
      options: [{ ignores: ["exported"] }],
    },
    { code: "/** Adds. */\nfunction add() {}", options: [{ ignores: ["!exported"] }] },
    { code: "// Adds.\nfunction add() {}", options: [{ commentTypes: ["jsdoc"] }] },
    "/** A limit. */\nconst limit = 3;",
  ],
  invalid: [
    {
      code: "/** Adds. */\nfunction add() {}\n/** Subtracts. */\nexport function subtract() {}",
      options: [{ ignores: ["exported"], message: "Only exported functions are documented." }],
      errors: [
        {
          messageId: "custom",
          data: { message: "Only exported functions are documented." },
          line: 1,
          suggestions: [
            {
              messageId: "remove",
              output: "function add() {}\n/** Subtracts. */\nexport function subtract() {}",
            },
          ],
        },
      ],
    },
    {
      code: "/** Adds. */\nfunction add() {}",
      errors: [
        {
          messageId: "comment",
          suggestions: [{ messageId: "remove", output: "function add() {}" }],
        },
      ],
    },
    {
      code: "// Adds.\nexport function add() {}",
      errors: [
        {
          messageId: "comment",
          suggestions: [{ messageId: "remove", output: "export function add() {}" }],
        },
      ],
    },
    {
      code: "// Adds,\n// then rounds.\nexport function add() {}",
      errors: [
        {
          messageId: "comment",
          line: 1,
          suggestions: [
            { messageId: "remove", output: "// then rounds.\nexport function add() {}" },
          ],
        },
        {
          messageId: "comment",
          line: 2,
          suggestions: [{ messageId: "remove", output: "// Adds,\nexport function add() {}" }],
        },
      ],
    },
    {
      code: "/** Adds. */\nexport default function add() {}",
      errors: [
        {
          messageId: "comment",
          suggestions: [{ messageId: "remove", output: "export default function add() {}" }],
        },
      ],
    },
    {
      code: "/** Adds. */\nexport const add = () => 1;",
      errors: [
        {
          messageId: "comment",
          suggestions: [{ messageId: "remove", output: "export const add = () => 1;" }],
        },
      ],
    },
    {
      code: "/** Adds. */\nconst add = function () {};",
      errors: [
        {
          messageId: "comment",
          suggestions: [{ messageId: "remove", output: "const add = function () {};" }],
        },
      ],
    },
    {
      code: "/** Overload. */\nexport function f(a: string): void;\nexport function f(a: unknown) {}",
      errors: [
        {
          messageId: "comment",
          suggestions: [
            {
              messageId: "remove",
              output: "export function f(a: string): void;\nexport function f(a: unknown) {}",
            },
          ],
        },
      ],
    },
    {
      code: "/** Declared. */\ndeclare function f(): void;",
      errors: [
        {
          messageId: "comment",
          suggestions: [{ messageId: "remove", output: "declare function f(): void;" }],
        },
      ],
    },
    {
      code: "export function outer() {\n  /** Inner. */\n  function inner() {}\n  // Helper.\n  const helper = () => 1;\n  return inner() + helper();\n}",
      errors: [
        {
          messageId: "comment",
          line: 2,
          suggestions: [
            {
              messageId: "remove",
              output:
                "export function outer() {\n  function inner() {}\n  // Helper.\n  const helper = () => 1;\n  return inner() + helper();\n}",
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
                "export function outer() {\n  /** Inner. */\n  function inner() {}\n  const helper = () => 1;\n  return inner() + helper();\n}",
            },
          ],
        },
      ],
    },
    {
      code: "/** Adds. */\nfunction add() {}\n/** Subtracts. */\nexport function subtract() {}",
      options: [{ ignores: ["exported"] }],
      errors: [
        {
          messageId: "comment",
          line: 1,
          suggestions: [
            {
              messageId: "remove",
              output: "function add() {}\n/** Subtracts. */\nexport function subtract() {}",
            },
          ],
        },
      ],
    },
    {
      code: "/** Adds. */\nexport function add() {}",
      options: [{ ignores: ["!exported"] }],
      errors: [
        {
          messageId: "comment",
          suggestions: [{ messageId: "remove", output: "export function add() {}" }],
        },
      ],
    },
  ],
});
