import { ruleTester } from "eslint-agents-kit/testing";

import { noComments } from "../src/rules/no-comments.js";
import { noFunctionComments } from "../src/rules/no-function-comments.js";
import { noStatementComments } from "../src/rules/no-statement-comments.js";
import { noTrailingComments } from "../src/rules/no-trailing-comments.js";

const TICKETED_TODO = "TODO\\([A-Z]+-\\d+\\)";
const TICKET = "[A-Z]+-\\d+:";
const settings = { "agent-comments": { allow: [TICKETED_TODO] } };

const removed = (line: number, output: string) => ({
  output,
  errors: [
    {
      messageId: "comment" as const,
      line,
      suggestions: [{ messageId: "remove" as const, output }],
    },
  ],
});

ruleTester.run("allow on no-statement-comments", noStatementComments, {
  valid: [
    { code: "function f() {\n  // TODO(PAY-123) drop this\n  return 1;\n}", settings },
    {
      code: "function f() {\n  // PAY-412: the gateway rounds down, so\n  // add one before sending.\n  return 1;\n}",
      options: [{ allow: [TICKET] }],
    },
    {
      code: "function f() {\n  /* TODO(PAY-123) drop this\n     over two lines */\n  return 1;\n}",
      settings,
    },
    {
      code: "function f() {\n  // the gateway rounds down, see PAY-412\n  return 1;\n}",
      options: [{ allow: ["[\\s\\S]*\\b[A-Z]+-\\d+\\b"] }],
    },
  ],
  invalid: [
    {
      code: "function f() {\n  // TODO drop this\n  return 1;\n}",
      settings,
      ...removed(2, "function f() {\n  return 1;\n}"),
    },
    {
      code: "function f() {\n  // TODO(PAY-123) drop this\n  return 1;\n}",
      settings,
      options: [{ allow: [] }],
      ...removed(2, "function f() {\n  return 1;\n}"),
    },
    {
      code: "function f() {\n  // TODO(PAY-123) drop this\n  // PAY-412: rounds down\n  return 1;\n}",
      settings,
      options: [{ allow: [TICKET] }],
      ...removed(2, "function f() {\n  // PAY-412: rounds down\n  return 1;\n}"),
    },
    {
      code: "function f() {\n  // PAY-412: rounds down\n\n  // add one\n  return 1;\n}",
      options: [{ allow: [TICKET] }],
      ...removed(4, "function f() {\n  // PAY-412: rounds down\n\n  return 1;\n}"),
    },
    {
      code: "function f() {\n  // PAY-412: rounds down\n    // indented differently\n  return 1;\n}",
      options: [{ allow: [TICKET] }],
      ...removed(3, "function f() {\n  // PAY-412: rounds down\n  return 1;\n}"),
    },
    {
      code: "function f() {\n  /* PAY-412: rounds down */\n  // add one\n  return 1;\n}",
      options: [{ allow: [TICKET] }],
      ...removed(3, "function f() {\n  /* PAY-412: rounds down */\n  return 1;\n}"),
    },
    {
      code: "function f() {\n  // the gateway rounds down, see PAY-412\n  return 1;\n}",
      options: [{ allow: [TICKET] }],
      ...removed(2, "function f() {\n  return 1;\n}"),
    },
  ],
});

ruleTester.run("allow on no-trailing-comments", noTrailingComments, {
  valid: [{ code: "const a = 1; // TODO(PAY-123) make this configurable", settings }],
  invalid: [
    {
      code: "const a = 1; // TODO(PAY-123) make this configurable\nconst b = 2;",
      settings,
      options: [{ allow: [] }],
      ...removed(1, "const a = 1;\nconst b = 2;"),
    },
  ],
});

ruleTester.run("allow on no-function-comments", noFunctionComments, {
  valid: [{ code: "/**\n * TODO(PAY-123) split this up\n */\nfunction f() {}", settings }],
  invalid: [
    {
      code: "/**\n * Adds one.\n */\nfunction f() {}",
      settings,
      errors: [
        { messageId: "comment", suggestions: [{ messageId: "remove", output: "function f() {}" }] },
      ],
    },
  ],
});

ruleTester.run("allow on no-comments", noComments, {
  valid: [
    { code: "// TODO(PAY-123) drop this\nconst a = 1;", settings },
    { code: "// Arrange\nconst a = 1;", options: [{ allow: ["(?:Arrange|Act|Assert)$"] }] },
  ],
  invalid: [
    {
      code: "// TODO(PAY-123) drop this\nconst a = 1;",
      settings,
      options: [{ allow: ["(?:Arrange|Act|Assert)$"] }],
      errors: [
        {
          messageId: "comment",
          line: 1,
          suggestions: [{ messageId: "remove", output: "const a = 1;" }],
        },
      ],
    },
  ],
});
