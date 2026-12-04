import { noFunctionComments } from "../../src/rules/no-function-comments.js";
import { ruleTester } from "../rule-tester.js";

ruleTester.run("no-function-comments", noFunctionComments, {
  valid: [
    "function add() {}",
    "const a = 1;\n// a divider\n\nfunction add() {}",
    { code: "/** Adds. */\nexport function add() {}", options: [{ exclude: ["exported"] }] },
    {
      code: "/** Adds. */\nfunction add() {}\nexport { add };",
      options: [{ exclude: ["exported"] }],
    },
    {
      code: "/** Adds. */\nfunction add() {}\nexport default add;",
      options: [{ exclude: ["exported"] }],
    },
    { code: "/** Adds. */\nfunction add() {}", options: [{ exclude: ["notExported"] }] },
    { code: "// Adds.\nfunction add() {}", options: [{ commentTypes: ["jsdoc"] }] },
    "/** A limit. */\nconst limit = 3;",
  ],
  invalid: [
    { code: "/** Adds. */\nfunction add() {}", errors: [{ messageId: "comment" }] },
    { code: "// Adds.\nexport function add() {}", errors: [{ messageId: "comment" }] },
    {
      code: "// Adds,\n// then rounds.\nexport function add() {}",
      errors: [
        { messageId: "comment", line: 1 },
        { messageId: "comment", line: 2 },
      ],
    },
    { code: "/** Adds. */\nexport default function add() {}", errors: [{ messageId: "comment" }] },
    { code: "/** Adds. */\nexport const add = () => 1;", errors: [{ messageId: "comment" }] },
    { code: "/** Adds. */\nconst add = function () {};", errors: [{ messageId: "comment" }] },
    {
      code: "/** Overload. */\nexport function f(a: string): void;\nexport function f(a: unknown) {}",
      errors: [{ messageId: "comment" }],
    },
    { code: "/** Declared. */\ndeclare function f(): void;", errors: [{ messageId: "comment" }] },
    {
      code: "export function outer() {\n  /** Inner. */\n  function inner() {}\n  // Helper.\n  const helper = () => 1;\n  return inner() + helper();\n}",
      errors: [
        { messageId: "comment", line: 2 },
        { messageId: "comment", line: 4 },
      ],
    },
    {
      code: "/** Adds. */\nfunction add() {}\n/** Subtracts. */\nexport function subtract() {}",
      options: [{ exclude: ["exported"] }],
      errors: [{ messageId: "comment", line: 1 }],
    },
    {
      code: "/** Adds. */\nexport function add() {}",
      options: [{ exclude: ["notExported"] }],
      errors: [{ messageId: "comment" }],
    },
  ],
});
