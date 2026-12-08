import { Linter } from "eslint";
import { ruleTester } from "eslint-agents-kit/testing";
import { describe, expect, it } from "vitest";

import agentComments from "../src/index.js";
import { noComments } from "../src/rules/no-comments.js";
import { noFunctionComments } from "../src/rules/no-function-comments.js";
import { noStatementComments } from "../src/rules/no-statement-comments.js";
import { noTrailingComments } from "../src/rules/no-trailing-comments.js";
import { readSettings } from "../src/settings.js";

const TICKETED_TODO = "^TODO\\([A-Z]+-\\d+\\)";
const TICKET = "^[A-Z]+-\\d+:";
const MENTIONS_TICKET = "\\b[A-Z]+-\\d+\\b";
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
      options: [{ allow: [MENTIONS_TICKET] }],
    },
    {
      code: "function f() {\n  /* the gateway rounds down,\n     see PAY-412 */\n  return 1;\n}",
      options: [{ allow: [MENTIONS_TICKET] }],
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
  valid: [
    { code: "/**\n * TODO(PAY-123) split this up\n */\nfunction f() {}", settings },
    {
      code: "/**\n * Adds one.\n * @deprecated Use `g`.\n */\nfunction f() {}",
      options: [{ allow: ["@deprecated\\b"] }],
    },
  ],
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
    { code: "// Arrange\nconst a = 1;", options: [{ allow: ["^(?:Arrange|Act|Assert)$"] }] },
  ],
  invalid: [
    {
      code: "// TODO(PAY-123) drop this\nconst a = 1;",
      settings,
      options: [{ allow: ["^(?:Arrange|Act|Assert)$"] }],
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

describe("the unicode flag", () => {
  it("compiles allow patterns with it", () => {
    expect(() => readSettings({ "agent-comments": { allow: ["jscpd\\:ignore"] } })).toThrow(
      /allow has an invalid regular expression/,
    );
  });

  it("compiles directives without it, as before", () => {
    const { directives } = readSettings({ "agent-comments": { directives: ["jscpd\\:ignore"] } });
    expect(directives.some((pattern) => pattern.test("jscpd:ignore-start"))).toBe(true);
  });
});

describe("allow patterns that do not compile", () => {
  it("names the allow setting and the pattern", () => {
    expect(() => readSettings({ "agent-comments": { allow: ["TODO("] } })).toThrow(
      /^settings\["agent-comments"\]\.allow has an invalid regular expression "TODO\("/,
    );
  });

  it("names the directives setting and the pattern", () => {
    expect(() => readSettings({ "agent-comments": { directives: ["[a-"] } })).toThrow(
      /^settings\["agent-comments"\]\.directives has an invalid regular expression "\[a-"/,
    );
  });

  it("names the allow option and the pattern", () => {
    const linter = new Linter();
    expect(() =>
      linter.verify("// a\nconst a = 1;", {
        plugins: { "agent-comments": agentComments },
        rules: { "agent-comments/no-comments": ["error", { allow: ["\\p{Nope}"] }] },
      }),
    ).toThrow(/The `allow` option has an invalid regular expression "\\\\p\{Nope\}"/);
  });
});
