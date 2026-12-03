import { noStatementComments } from "../../src/rules/no-statement-comments.js";
import { ruleTester } from "../rule-tester.js";

ruleTester.run("no-statement-comments", noStatementComments, {
  valid: [
    "const a = 1;",
    "/** A shape. */\nexport interface Shape {\n  /** Width in pixels. */\n  width: number;\n}",
    "/** A size. */\ntype Size = number;",
    "/** Adds. */\nexport function add() {}",
    "/** Adds. */\nexport const add = () => 1;",
    "export class Store {\n  /** Reads a value. */\n  read() {}\n}",
    "function f() {\n  // eslint-disable-next-line no-console\n  console.log(1);\n}",
    "function f() {\n  // @ts-expect-error testing\n  g(1);\n}",
    "const a = 1; // trailing belongs to another rule",
    {
      code: "const a = 1;\nfunction f() {\n  // narration\n  return 1;\n}",
      options: [{ commentTypes: ["block", "jsdoc"] }],
    },
    {
      code: "const a = 1;\n/** A config. */\nexport const config = {};",
    },
    {
      code: "const a = 1;\n/** A handler. */\nexport const handler = make();",
      settings: { "agent-comments": { contracts: ["VariableDeclaration"] } },
    },
  ],
  invalid: [
    {
      code: "function f() {\n  // add one\n  return 1 + 1;\n}",
      errors: [{ messageId: "statement", line: 2 }],
    },
    {
      code: "const a = 1;\n\n// ---- helpers ----\n\nconst b = 2;",
      errors: [{ messageId: "statement", line: 3 }],
    },
    {
      code: "const a = 1;\n// The exported adder.\nexport function add() {}",
      errors: [{ messageId: "statement", line: 2 }],
    },
    {
      code: "export function f() {\n  /** Not a contract. */\n  const x = 1;\n  return x;\n}",
      errors: [{ messageId: "statement", line: 2 }],
    },
    {
      code: "export interface Shape {\n  // width\n  width: number;\n}",
      errors: [{ messageId: "statement", line: 2 }],
    },
    {
      code: "const a = 1;\n/** A size. */\ntype Size = number;",
      settings: { "agent-comments": { contracts: ["TSInterfaceDeclaration"] } },
      errors: [{ messageId: "statement", line: 2 }],
    },
  ],
});
