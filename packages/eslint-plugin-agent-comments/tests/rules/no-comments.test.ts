import { noComments } from "../../src/rules/no-comments.js";
import { ruleTester } from "../rule-tester.js";

ruleTester.run("no-comments", noComments, {
  valid: [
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
  ],
  invalid: [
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
      code: "// header\nconst a = 1;",
      options: [{ contexts: ["Program"] }],
      errors: [{ messageId: "comment" }],
    },
  ],
});
