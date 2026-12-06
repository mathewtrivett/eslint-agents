import { noTrailingComments } from "../../src/rules/no-trailing-comments.js";
import { ruleTester } from "eslint-agents-kit/testing";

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
      code: "const A = () => <p><b>x</b> {/* c */} <i>y</i></p>;",
      languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
      filename: "component.tsx",
      output: null,
      errors: [{ messageId: "comment", suggestions: [] }],
    },
    {
      code: "const A = () => (\n  <p>\n    <b>x</b> {/* c */}\n    <i>y</i>\n  </p>\n);",
      languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
      filename: "component.tsx",
      output: null,
      errors: [{ messageId: "comment", suggestions: [] }],
    },
    {
      code: "const A = () => (\n  <p>\n    <b>x</b>\n    {/* c */} <i>y</i>\n  </p>\n);",
      languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
      filename: "component.tsx",
      output: null,
      errors: [{ messageId: "comment", suggestions: [] }],
    },
    {
      code: 'const A = () => (\n  <div>\n    {/* @ts-expect-error legacy */}\n    {/* note */}\n    <Foo a="s" />\n  </div>\n);',
      languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
      filename: "component.tsx",
      output: null,
      errors: [{ messageId: "comment", suggestions: [] }],
    },
    {
      code: "const A = () => (\n  <div>\n    {/* eslint-disable-next-line no-restricted-syntax */}\n\n    {/* note */}\n    <Foo />\n  </div>\n);",
      languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
      filename: "component.tsx",
      output: null,
      errors: [{ messageId: "comment", suggestions: [] }],
    },
    {
      code: "function f(x) {\n  return/* a */x;\n}",
      output: null,
      errors: [
        {
          messageId: "comment",
          suggestions: [{ messageId: "remove", output: "function f(x) {\n  return x;\n}" }],
        },
      ],
    },
    {
      code: "function f(x) {\n  return/* c */ x;\n}",
      output: null,
      errors: [
        {
          messageId: "comment",
          suggestions: [{ messageId: "remove", output: "function f(x) {\n  return x;\n}" }],
        },
      ],
    },
    {
      code: "const t = typeof/* c */ x;",
      output: null,
      errors: [
        {
          messageId: "comment",
          suggestions: [{ messageId: "remove", output: "const t = typeof x;" }],
        },
      ],
    },
    {
      code: "const i = a/* c */ instanceof B;",
      output: null,
      errors: [
        {
          messageId: "comment",
          suggestions: [{ messageId: "remove", output: "const i = a instanceof B;" }],
        },
      ],
    },
    {
      code: "for (const k/* c */ in o) g(k);",
      output: null,
      errors: [
        {
          messageId: "comment",
          suggestions: [{ messageId: "remove", output: "for (const k in o) g(k);" }],
        },
      ],
    },
    {
      code: "const s = 1 /* c */.toString();",
      output: null,
      errors: [
        {
          messageId: "comment",
          suggestions: [{ messageId: "remove", output: "const s = 1 .toString();" }],
        },
      ],
    },
    {
      code: "function f() {\n  const/**/x = 1;\n  return x;\n}",
      output: null,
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
      output: null,
      errors: [
        {
          messageId: "comment",
          suggestions: [{ messageId: "remove", output: "function f(x) {\n  return \n x;\n}" }],
        },
      ],
    },
    {
      code: "function f(x) {\r\n  return /*\r\n */ x;\r\n}",
      output: null,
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
      output: null,
      errors: [
        { messageId: "comment", suggestions: [{ messageId: "remove", output: "call(a );" }] },
      ],
    },
    {
      code: "const x = /** @type {Size} */ (y);",
      output: null,
      errors: [
        { messageId: "comment", suggestions: [{ messageId: "remove", output: "const x =  (y);" }] },
      ],
    },
    {
      code: "const el = (\n  <div>\n    {/* c */}\n    <span />\n  </div>\n);",
      languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
      filename: "component.tsx",
      output: null,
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
      output: null,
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
      output: null,
      errors: [{ messageId: "comment", suggestions: [] }],
    },
    {
      code: "const el = <p><b />{/* c */}two</p>;",
      languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
      filename: "component.tsx",
      output: null,
      errors: [{ messageId: "comment", suggestions: [] }],
    },
    {
      code: "function f() {\n  return 30; /* a\n  b */\n}",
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
      output: "const a = 1;",
      errors: [
        { messageId: "comment", suggestions: [{ messageId: "remove", output: "const a = 1;" }] },
      ],
    },
    {
      code: "call(/* retries */ 3);",
      output: null,
      errors: [
        { messageId: "comment", suggestions: [{ messageId: "remove", output: "call( 3);" }] },
      ],
    },
    {
      code: "const a = 1; // seconds",
      options: [{ message: "Name the unit in the variable." }],
      output: "const a = 1;",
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
      output: "const timeout = 30;",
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
      output: "const a = 1;\nconst b = 2;",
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
