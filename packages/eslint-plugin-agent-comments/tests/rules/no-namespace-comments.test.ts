import { noNamespaceComments } from "../../src/rules/no-namespace-comments.js";
import { ruleTester } from "eslint-agents-kit/testing";

ruleTester.run("no-namespace-comments", noNamespaceComments, {
  valid: [
    "namespace Config {}",
    { code: "/** Config. */\nexport namespace Config {}", options: [{ ignores: ["exported"] }] },
  ],
  invalid: [
    {
      code: "/** Config. */\nnamespace Config {}",
      errors: [
        {
          messageId: "comment",
          suggestions: [{ messageId: "remove", output: "namespace Config {}" }],
        },
      ],
    },
    {
      code: '// Augments a module.\ndeclare module "a" {}',
      errors: [
        {
          messageId: "comment",
          suggestions: [{ messageId: "remove", output: 'declare module "a" {}' }],
        },
      ],
    },
  ],
});
