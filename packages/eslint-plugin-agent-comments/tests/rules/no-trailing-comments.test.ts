import { noTrailingComments } from "../../src/rules/no-trailing-comments.js";
import { ruleTester } from "../rule-tester.js";

ruleTester.run("no-trailing-comments", noTrailingComments, {
  valid: [
    "const a = 1;\n// on its own line\nconst b = 2;",
    "const a = 1; // eslint-disable-line no-console",
    "const a = /* @__PURE__ */ make();",
    "/** Doc. */ export function f() {}",
    { code: "const a = 1; // seconds", options: [{ commentTypes: ["block", "jsdoc"] }] },
  ],
  invalid: [
    {
      code: "function f(x) {\n  return/* a */x;\n}",
      options: [{ fix: true }],
      errors: [
        {
          messageId: "comment",
          suggestions: [{ messageId: "remove", output: "function f(x) {\n  return x;\n}" }],
        },
      ],
    },
    {
      code: "function f(x) {\n  return/* c */ x;\n}",
      options: [{ fix: true }],
      errors: [
        {
          messageId: "comment",
          suggestions: [{ messageId: "remove", output: "function f(x) {\n  return x;\n}" }],
        },
      ],
    },
    {
      code: "const t = typeof/* c */ x;",
      options: [{ fix: true }],
      errors: [
        {
          messageId: "comment",
          suggestions: [{ messageId: "remove", output: "const t = typeof x;" }],
        },
      ],
    },
    {
      code: "const i = a/* c */ instanceof B;",
      options: [{ fix: true }],
      errors: [
        {
          messageId: "comment",
          suggestions: [{ messageId: "remove", output: "const i = a instanceof B;" }],
        },
      ],
    },
    {
      code: "for (const k/* c */ in o) g(k);",
      options: [{ fix: true }],
      errors: [
        {
          messageId: "comment",
          suggestions: [{ messageId: "remove", output: "for (const k in o) g(k);" }],
        },
      ],
    },
    {
      code: "const s = 1 /* c */.toString();",
      options: [{ fix: true }],
      errors: [
        {
          messageId: "comment",
          suggestions: [{ messageId: "remove", output: "const s = 1 .toString();" }],
        },
      ],
    },
    {
      code: "function f() {\n  const/**/x = 1;\n  return x;\n}",
      options: [{ fix: true }],
      errors: [
        {
          messageId: "comment",
          suggestions: [
            { messageId: "remove", output: "function f() {\n  const x = 1;\n  return x;\n}" },
          ],
        },
      ],
    },
    {
      code: "function f(x) {\n  return /*\n */ x;\n}",
      options: [{ fix: true }],
      errors: [
        {
          messageId: "comment",
          suggestions: [{ messageId: "remove", output: "function f(x) {\n  return \n x;\n}" }],
        },
      ],
    },
    {
      code: "function f(x) {\r\n  return /*\r\n */ x;\r\n}",
      options: [{ fix: true }],
      errors: [
        {
          messageId: "comment",
          suggestions: [
            { messageId: "remove", output: "function f(x) {\r\n  return \r\n x;\r\n}" },
          ],
        },
      ],
    },
    {
      code: "call(a /* retries */);",
      options: [{ fix: true }],
      errors: [
        { messageId: "comment", suggestions: [{ messageId: "remove", output: "call(a );" }] },
      ],
    },
    {
      code: "const x = /** @type {Size} */ (y);",
      options: [{ fix: true }],
      errors: [
        { messageId: "comment", suggestions: [{ messageId: "remove", output: "const x =  (y);" }] },
      ],
    },
    {
      code: "const el = (\n  <div>\n    {/* c */}\n    <span />\n  </div>\n);",
      languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
      filename: "component.tsx",
      options: [{ fix: true }],
      errors: [
        {
          messageId: "comment",
          suggestions: [
            { messageId: "remove", output: "const el = (\n  <div>\n    <span />\n  </div>\n);" },
          ],
        },
      ],
    },
    {
      code: "const el = <p><b />{/* c */}<i /></p>;",
      languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
      filename: "component.tsx",
      options: [{ fix: true }],
      errors: [
        {
          messageId: "comment",
          suggestions: [{ messageId: "remove", output: "const el = <p><b /><i /></p>;" }],
        },
      ],
    },
    {
      code: "const el = <p>one{/* c */}\n  two</p>;",
      languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
      filename: "component.tsx",
      options: [{ fix: true }],
      errors: [{ messageId: "comment", suggestions: [] }],
    },
    {
      code: "const el = <p><b />{/* c */}two</p>;",
      languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
      filename: "component.tsx",
      options: [{ fix: true }],
      errors: [{ messageId: "comment", suggestions: [] }],
    },
    {
      code: "function f() {\n  return 30; /* a\n  b */\n}",
      options: [{ fix: true }],
      output: "function f() {\n  return 30;\n}",
      errors: [
        {
          messageId: "comment",
          suggestions: [{ messageId: "remove", output: "function f() {\n  return 30;\n}" }],
        },
      ],
    },
    {
      code: "function f() {\n  return 30; // seconds\n}",
      options: [{ fix: true }],
      output: "function f() {\n  return 30;\n}",
      errors: [
        {
          messageId: "comment",
          suggestions: [{ messageId: "remove", output: "function f() {\n  return 30;\n}" }],
        },
      ],
    },
    {
      code: "const a = 1; /* seconds */",
      options: [{ fix: true }],
      output: "const a = 1;",
      errors: [
        { messageId: "comment", suggestions: [{ messageId: "remove", output: "const a = 1;" }] },
      ],
    },
    {
      code: "call(/* retries */ 3);",
      options: [{ fix: true }],
      errors: [
        { messageId: "comment", suggestions: [{ messageId: "remove", output: "call( 3);" }] },
      ],
    },
    {
      code: "const a = 1; // seconds",
      options: [{ message: "Name the unit in the variable." }],
      errors: [
        {
          messageId: "custom",
          data: { message: "Name the unit in the variable." },
          suggestions: [{ messageId: "remove", output: "const a = 1;" }],
        },
      ],
    },
    {
      code: "const timeout = 30; // seconds",
      errors: [
        {
          messageId: "comment",
          suggestions: [{ messageId: "remove", output: "const timeout = 30;" }],
        },
      ],
    },
    {
      code: "call(/* retries */ 3);",
      errors: [
        { messageId: "comment", suggestions: [{ messageId: "remove", output: "call( 3);" }] },
      ],
    },
    {
      code: "const a = 1; // about a\nconst b = 2;",
      errors: [
        {
          messageId: "comment",
          line: 1,
          suggestions: [{ messageId: "remove", output: "const a = 1;\nconst b = 2;" }],
        },
      ],
    },
  ],
});
