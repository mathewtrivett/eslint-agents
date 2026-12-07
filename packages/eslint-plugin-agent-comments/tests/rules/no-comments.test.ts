import { noComments } from "../../src/rules/no-comments.js";
import { ruleTester } from "eslint-agents-kit/testing";

const ENVIRONMENT = "environment";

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
    "switch (x) {\n  case 1:\n    g();\n  // falls through\n  case 2:\n    h();\n}",
    "switch (x) {\n  case 1:\n    g();\n  // Fall Through to two\n  case 2:\n    h();\n}",
    "switch (x) {\n  case 1:\n    g();\n    break;\n  // No default\n}",
    "run(cmd); // NOSONAR",
    "run(cmd); // nosemgrep: javascript.lang.security.audit",
    "// cspell:disable-next-line\nrun('qwzxv');",
    "// noinspection JSUnusedLocalSymbols\nconst unused = 1;",
    "f();\n// @refresh reset",
    `/**\n * @jest-${ENVIRONMENT} jsdom\n */\ntest();`,
    `/** @jest-${ENVIRONMENT}-options {"url": "https://example.test/"} */\ntest();`,
    `// @vitest-${ENVIRONMENT} happy-dom\ntest();`,
    {
      code: "// a note\n/* a block */\nconst a = 1;",
      options: [{ commentTypes: ["jsdoc"] }],
    },
    {
      code: "/** A size. */\nexport type Size = number;\n// elsewhere\nconst a = 1;",
      options: [{ contexts: ["FunctionDeclaration"] }],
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
      output: null,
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
      output: null,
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
      output: null,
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
      code: "// header\nconst a = 1;",
      options: [{ contexts: ["Program"] }],
      errors: [
        { messageId: "comment", suggestions: [{ messageId: "remove", output: "const a = 1;" }] },
      ],
    },
  ],
});
