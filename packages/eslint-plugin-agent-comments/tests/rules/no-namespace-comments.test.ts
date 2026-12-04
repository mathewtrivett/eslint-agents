import { noNamespaceComments } from "../../src/rules/no-namespace-comments.js";
import { ruleTester } from "../rule-tester.js";

ruleTester.run("no-namespace-comments", noNamespaceComments, {
  valid: [
    "namespace Config {}",
    { code: "/** Config. */\nexport namespace Config {}", options: [{ ignores: ["exported"] }] },
  ],
  invalid: [
    { code: "/** Config. */\nnamespace Config {}", errors: [{ messageId: "comment" }] },
    {
      code: '// Augments a module.\ndeclare module "a" {}',
      errors: [{ messageId: "comment" }],
    },
  ],
});
