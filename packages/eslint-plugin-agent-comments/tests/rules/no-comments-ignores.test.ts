import { noComments } from "../../src/rules/no-comments.js";
import { ruleTester } from "eslint-agents-kit/testing";

ruleTester.run("no-comments ignores", noComments, {
  valid: [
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
      output:
        "// A header.\n\n/** Adds. */\nexport function add(a: number) {\n  return a;\n}\n/** Helps. */\nfunction help() {}",
      errors: [
        {
          messageId: "comment",
          line: 1,
          suggestions: [
            {
              messageId: "remove",
              output:
                "/** Adds. */\nexport function add(a: number) {\n  // narration\n  return a; // trailing\n}\n/** Helps. */\nfunction help() {}",
            },
          ],
        },
        {
          messageId: "comment",
          line: 5,
          suggestions: [
            {
              messageId: "remove",
              output:
                "// A header.\n\n/** Adds. */\nexport function add(a: number) {\n  return a; // trailing\n}\n/** Helps. */\nfunction help() {}",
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
                "// A header.\n\n/** Adds. */\nexport function add(a: number) {\n  // narration\n  return a;\n}\n/** Helps. */\nfunction help() {}",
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
                "// A header.\n\n/** Adds. */\nexport function add(a: number) {\n  // narration\n  return a; // trailing\n}\nfunction help() {}",
            },
          ],
        },
      ],
    },
    {
      code: "/** Helps. */\nfunction help() {\n  // narration\n}\n/** Adds. */\nexport function add() {}",
      options: [{ ignores: ["!exported"] }],
      output: null,
      errors: [
        {
          messageId: "comment",
          line: 3,
          suggestions: [
            {
              messageId: "remove",
              output: "/** Helps. */\nfunction help() {\n}\n/** Adds. */\nexport function add() {}",
            },
          ],
        },
        {
          messageId: "comment",
          line: 5,
          suggestions: [
            {
              messageId: "remove",
              output:
                "/** Helps. */\nfunction help() {\n  // narration\n}\nexport function add() {}",
            },
          ],
        },
      ],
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
      output: null,
      errors: [
        {
          messageId: "comment",
          line: 5,
          suggestions: [
            {
              messageId: "remove",
              output:
                "/** A store. */\nexport class Store {\n  /** Reads. */\n  read() {\n  }\n}\n/** A cache. */\nclass Cache {}\n// elsewhere\nconst a = 1;",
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
                "/** A store. */\nexport class Store {\n  /** Reads. */\n  read() {\n    // narration\n  }\n}\nclass Cache {}\n// elsewhere\nconst a = 1;",
            },
          ],
        },
      ],
    },
    {
      code: "/** Adds. */\nexport function add() {}\n/** Helps. */\nfunction help() {}",
      options: [{ contexts: ["*"], ignores: ["exported"] }],
      errors: [
        {
          messageId: "comment",
          line: 3,
          suggestions: [
            {
              messageId: "remove",
              output: "/** Adds. */\nexport function add() {}\nfunction help() {}",
            },
          ],
        },
      ],
    },
  ],
});
