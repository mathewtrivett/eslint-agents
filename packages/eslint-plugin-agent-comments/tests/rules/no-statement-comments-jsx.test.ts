import { noStatementComments } from "../../src/rules/no-statement-comments.js";
import { ruleTester } from "eslint-agents-kit/testing";

ruleTester.run("no-statement-comments in JSX", noStatementComments, {
  valid: [
    {
      code: "const el = <p><b>x</b> {/* trailing belongs to another rule */}</p>;",
      languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
      filename: "component.tsx",
    },
  ],
  invalid: [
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
      code: "const el = (\n  <div>\n    {/*\n      many lines\n    */}\n    <span />\n  </div>\n);",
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
  ],
});
