import { noInternalComments } from "../../src/rules/no-internal-comments.js";
import { ruleTester } from "../rule-tester.js";

ruleTester.run("no-internal-comments", noInternalComments, {
  valid: [
    "/** Adds. */\nexport function add() {}",
    "/** Adds. */\nexport default function add() {}",
    "/** Adds. */\nexport const add = () => 1;",
    "/** A store. */\nexport class Store {\n  /** Reads. */\n  read() {}\n}",
    "/** Adds. */\nfunction add() {}\nexport { add };",
    "/** Adds. */\nfunction add() {}\nexport default add;",
    "/** Overload. */\nexport function f(a: string): void;\nexport function f(a: unknown) {}",
    "function add() {}",
    "// a line comment is another rule's\nfunction add() {}",
    "/** A shape. */\ninterface Shape { width: number }",
    {
      code: "/** Adds. */\nfunction add() {}",
      options: [{ commentTypes: ["line", "block"] }],
    },
  ],
  invalid: [
    {
      code: "/** Adds. */\nfunction add() {}",
      errors: [{ messageId: "internal", data: { subject: "function" } }],
    },
    {
      code: "export function outer() {\n  /** Inner. */\n  function inner() {}\n  return inner;\n}",
      errors: [{ messageId: "internal", data: { subject: "function" } }],
    },
    {
      code: "/** A store. */\nclass Store {}",
      errors: [{ messageId: "internal", data: { subject: "class" } }],
    },
    {
      code: "class Store {\n  /** Reads. */\n  read() {}\n}",
      errors: [{ messageId: "internalMember" }],
    },
    {
      code: "/** The limit. */\nconst limit = 3;",
      errors: [{ messageId: "internal", data: { subject: "variable" } }],
    },
    {
      code: "/** Declared. */\ndeclare function f(): void;",
      errors: [{ messageId: "internal", data: { subject: "function" } }],
    },
  ],
});
