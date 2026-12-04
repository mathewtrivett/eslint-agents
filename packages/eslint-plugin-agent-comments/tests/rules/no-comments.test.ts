import { noComments } from "../../src/rules/no-comments.js";
import { ruleTester } from "../rule-tester.js";

ruleTester.run("no-comments", noComments, {
  valid: [
    {
      code: "// a note\n\nfunction f() {}",
      options: [{ contexts: ["FunctionDeclaration"] }],
    },
    "const a = 1;",
    "// eslint-disable-next-line no-console\nconsole.log(1);",
    "#!/usr/bin/env node\nconst a = 1;",
    {
      code: "// a note\n/* a block */\nconst a = 1;",
      options: [{ commentTypes: ["jsdoc"] }],
    },
    {
      code: "/** A size. */\nexport type Size = number;\n// elsewhere\nconst a = 1;",
      options: [{ contexts: ["FunctionDeclaration"] }],
    },
    {
      code: "/** Adds. */\nexport function add() {}\nexport interface Shape {\n  /** Width. */\n  width: number;\n}",
      options: [{ ignores: ["exported"] }],
    },
    {
      code: "/** A shape. */\ninterface Shape {}\n/** A size. */\ntype Size = number;",
      options: [{ ignores: ["interface", "typeAlias"] }],
    },
  ],
  invalid: [
    {
      code: "// first\n// second\nexport function f() {}",
      options: [{ contexts: ["FunctionDeclaration"] }],
      errors: [1, 2].map((line) => ({ messageId: "comment" as const, line })),
    },
    {
      code: "/** A store. */\n@injectable()\nclass Store {}",
      options: [{ contexts: ["ClassDeclaration"] }],
      errors: [{ messageId: "comment", line: 1 }],
    },
    {
      code: "// a header\n\n// on f\nfunction f() {}",
      options: [{ contexts: [{ context: "FunctionDeclaration", message: "on f" }, "Program"] }],
      errors: [
        { messageId: "comment", line: 1 },
        { messageId: "custom", data: { message: "on f" }, line: 3 },
      ],
    },
    {
      code: "// a note\nconst a = 1;",
      options: [{ message: "No comments in this file." }],
      errors: [{ messageId: "custom", data: { message: "No comments in this file." } }],
    },
    {
      code: "/** Doc. */\nfunction f() {}\nfunction g() {\n  // inside\n}\n// elsewhere\nconst a = 1;",
      options: [
        {
          contexts: [{ context: "FunctionDeclaration[id.name='g']", message: "first" }, "Program"],
          message: "fallback",
        },
      ],
      errors: [
        { messageId: "custom", data: { message: "fallback" }, line: 1 },
        { messageId: "custom", data: { message: "first" }, line: 4 },
        { messageId: "custom", data: { message: "fallback" }, line: 6 },
      ],
    },
    {
      code: "// a note\nconst a = 1; /* why */\n/** Doc. */\nexport function f() {}",
      errors: [
        { messageId: "comment", line: 1 },
        { messageId: "comment", line: 2 },
        { messageId: "comment", line: 3 },
      ],
    },
    {
      code: "// a note\n/** Doc. */\nexport function f() {}",
      options: [{ commentTypes: ["jsdoc"] }],
      errors: [{ messageId: "comment", line: 2 }],
    },
    {
      code: "const a = 1;\n/** A size. */\nexport type Size = number;\nfunction f() {\n  // inside\n}",
      options: [{ contexts: ["TSTypeAliasDeclaration", "FunctionDeclaration"] }],
      errors: [
        { messageId: "comment", line: 2 },
        { messageId: "comment", line: 5 },
      ],
    },
    {
      code: "const a = 1;\n/** A size. */\nexport type Size = number;",
      options: [
        {
          contexts: [
            { context: "TSTypeAliasDeclaration", message: "Name the type so it needs no comment." },
          ],
        },
      ],
      errors: [{ messageId: "custom", data: { message: "Name the type so it needs no comment." } }],
    },
    {
      code: "export function f() {\n  const g = () => {\n    // nested\n  };\n}",
      options: [
        {
          contexts: [
            { context: "ArrowFunctionExpression", message: "first" },
            { context: "FunctionDeclaration", message: "second" },
          ],
        },
      ],
      errors: [{ messageId: "custom", data: { message: "first" } }],
    },
    {
      code: [
        "// A header.",
        "",
        "/** Adds. */",
        "export function add(a: number) {",
        "  // narration",
        "  return a; // trailing",
        "}",
        "/** Helps. */",
        "function help() {}",
      ].join("\n"),
      options: [{ ignores: ["exported"] }],
      errors: [1, 5, 6, 8].map((line) => ({ messageId: "comment" as const, line })),
    },
    {
      code: "/** Helps. */\nfunction help() {\n  // narration\n}\n/** Adds. */\nexport function add() {}",
      options: [{ ignores: ["!exported"] }],
      errors: [3, 5].map((line) => ({ messageId: "comment" as const, line })),
    },
    {
      code: [
        "/** A store. */",
        "export class Store {",
        "  /** Reads. */",
        "  read() {",
        "    // narration",
        "  }",
        "}",
        "/** A cache. */",
        "class Cache {}",
        "// elsewhere",
        "const a = 1;",
      ].join("\n"),
      options: [{ contexts: ["ClassDeclaration"], ignores: ["exported"] }],
      errors: [5, 8].map((line) => ({ messageId: "comment" as const, line })),
    },
    {
      code: "/** Adds. */\nexport function add() {}\n/** Helps. */\nfunction help() {}",
      options: [{ contexts: ["*"], ignores: ["exported"] }],
      errors: [{ messageId: "comment", line: 3 }],
    },
    {
      code: "// header\nconst a = 1;",
      options: [{ contexts: ["Program"] }],
      errors: [{ messageId: "comment" }],
    },
  ],
});
