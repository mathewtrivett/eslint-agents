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
    "const a = 1;\n//# sourceMappingURL=a.js.map",
    "const a = 1;\n//@ sourceURL=a.js",
    "/*# sourceMappingURL=data:application/json;base64,e30= */",
    "function f() {\n  // #region helpers\n  g();\n  // #endregion\n}",
    "run(cmd); // NOSONAR",
    "run(cmd); // nosemgrep: javascript.lang.security.audit",
    "// cspell:disable-next-line\nrun('qwzxv');",
    "// noinspection JSUnusedLocalSymbols\nconst unused = 1;",
    "f();\n// @refresh reset",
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
      errors: [
        {
          messageId: "comment",
          line: 1,
          suggestions: [{ messageId: "remove", output: "// second\nexport function f() {}" }],
        },
        {
          messageId: "comment",
          line: 2,
          suggestions: [{ messageId: "remove", output: "// first\nexport function f() {}" }],
        },
      ],
    },
    {
      code: "/** A store. */\n@injectable()\nclass Store {}",
      options: [{ contexts: ["ClassDeclaration"] }],
      errors: [
        {
          messageId: "comment",
          line: 1,
          suggestions: [{ messageId: "remove", output: "@injectable()\nclass Store {}" }],
        },
      ],
    },
    {
      code: "// a header\n\n// on f\nfunction f() {}",
      options: [{ contexts: [{ context: "FunctionDeclaration", message: "on f" }, "Program"] }],
      errors: [
        {
          messageId: "comment",
          line: 1,
          suggestions: [{ messageId: "remove", output: "// on f\nfunction f() {}" }],
        },
        {
          messageId: "custom",
          data: { message: "on f" },
          line: 3,
          suggestions: [{ messageId: "remove", output: "// a header\n\nfunction f() {}" }],
        },
      ],
    },
    {
      code: "// a note\nconst a = 1;",
      options: [{ message: "No comments in this file." }],
      errors: [
        {
          messageId: "custom",
          data: { message: "No comments in this file." },
          suggestions: [{ messageId: "remove", output: "const a = 1;" }],
        },
      ],
    },
    {
      code: "/** Doc. */\nfunction f() {}\nfunction g() {\n  // inside\n}\n// elsewhere\nconst a = 1;",
      options: [
        {
          contexts: [{ context: "FunctionDeclaration[id.name='g']", message: "first" }, "Program"],
          message: "fallback",
        },
      ],
      output: "/** Doc. */\nfunction f() {}\nfunction g() {\n}\n// elsewhere\nconst a = 1;",
      errors: [
        {
          messageId: "custom",
          data: { message: "fallback" },
          line: 1,
          suggestions: [
            {
              messageId: "remove",
              output: "function f() {}\nfunction g() {\n  // inside\n}\n// elsewhere\nconst a = 1;",
            },
          ],
        },
        {
          messageId: "custom",
          data: { message: "first" },
          line: 4,
          suggestions: [
            {
              messageId: "remove",
              output: "/** Doc. */\nfunction f() {}\nfunction g() {\n}\n// elsewhere\nconst a = 1;",
            },
          ],
        },
        {
          messageId: "custom",
          data: { message: "fallback" },
          line: 6,
          suggestions: [
            {
              messageId: "remove",
              output: "/** Doc. */\nfunction f() {}\nfunction g() {\n  // inside\n}\nconst a = 1;",
            },
          ],
        },
      ],
    },
    {
      code: "// a note\nconst a = 1; /* why */\n/** Doc. */\nexport function f() {}",
      output: "// a note\nconst a = 1;\n/** Doc. */\nexport function f() {}",
      errors: [
        {
          messageId: "comment",
          line: 1,
          suggestions: [
            {
              messageId: "remove",
              output: "const a = 1; /* why */\n/** Doc. */\nexport function f() {}",
            },
          ],
        },
        {
          messageId: "comment",
          line: 2,
          suggestions: [
            {
              messageId: "remove",
              output: "// a note\nconst a = 1;\n/** Doc. */\nexport function f() {}",
            },
          ],
        },
        {
          messageId: "comment",
          line: 3,
          suggestions: [
            {
              messageId: "remove",
              output: "// a note\nconst a = 1; /* why */\nexport function f() {}",
            },
          ],
        },
      ],
    },
    {
      code: "// a note\n/** Doc. */\nexport function f() {}",
      options: [{ commentTypes: ["jsdoc"] }],
      errors: [
        {
          messageId: "comment",
          line: 2,
          suggestions: [{ messageId: "remove", output: "// a note\nexport function f() {}" }],
        },
      ],
    },
    {
      code: "const a = 1;\n/** A size. */\nexport type Size = number;\nfunction f() {\n  // inside\n}",
      options: [{ contexts: ["TSTypeAliasDeclaration", "FunctionDeclaration"] }],
      output: "const a = 1;\n/** A size. */\nexport type Size = number;\nfunction f() {\n}",
      errors: [
        {
          messageId: "comment",
          line: 2,
          suggestions: [
            {
              messageId: "remove",
              output: "const a = 1;\nexport type Size = number;\nfunction f() {\n  // inside\n}",
            },
          ],
        },
        {
          messageId: "comment",
          line: 5,
          suggestions: [
            {
              messageId: "remove",
              output: "const a = 1;\n/** A size. */\nexport type Size = number;\nfunction f() {\n}",
            },
          ],
        },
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
      errors: [
        {
          messageId: "custom",
          data: { message: "Name the type so it needs no comment." },
          suggestions: [
            { messageId: "remove", output: "const a = 1;\nexport type Size = number;" },
          ],
        },
      ],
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
      output: "export function f() {\n  const g = () => {\n  };\n}",
      errors: [
        {
          messageId: "custom",
          data: { message: "first" },
          suggestions: [
            { messageId: "remove", output: "export function f() {\n  const g = () => {\n  };\n}" },
          ],
        },
      ],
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
      output: "/** Helps. */\nfunction help() {\n}\n/** Adds. */\nexport function add() {}",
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
      output:
        "/** A store. */\nexport class Store {\n  /** Reads. */\n  read() {\n  }\n}\n/** A cache. */\nclass Cache {}\n// elsewhere\nconst a = 1;",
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
    {
      code: "// header\nconst a = 1;",
      options: [{ contexts: ["Program"] }],
      errors: [
        { messageId: "comment", suggestions: [{ messageId: "remove", output: "const a = 1;" }] },
      ],
    },
  ],
});
