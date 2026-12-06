import { noClassComments } from "../../src/rules/no-class-comments.js";
import { ruleTester } from "eslint-agents-kit/testing";

ruleTester.run("no-class-comments", noClassComments, {
  valid: [
    "class Store {}",
    { code: "/** A store. */\nexport class Store {}", options: [{ ignores: ["exported"] }] },
    {
      code: "/** A store. */\nexport class Store {}",
      options: [{ ignores: ["!implements"] }],
    },
    {
      code: "/** A store. */\nexport class PostgresStore implements Store {}",
      options: [{ ignores: ["implements"] }],
    },
  ],
  invalid: [
    {
      code: "/** A store. */\nexport class Store {}",
      errors: [
        {
          messageId: "comment",
          suggestions: [{ messageId: "remove", output: "export class Store {}" }],
        },
      ],
    },
    {
      code: "// A store.\nclass Store {}",
      errors: [
        { messageId: "comment", suggestions: [{ messageId: "remove", output: "class Store {}" }] },
      ],
    },
    {
      code: "/** A store. */\n@injectable()\nexport class Store {}",
      errors: [
        {
          messageId: "comment",
          suggestions: [{ messageId: "remove", output: "@injectable()\nexport class Store {}" }],
        },
      ],
    },
    {
      code: "/** A store. */\nexport default class {}",
      errors: [
        {
          messageId: "comment",
          suggestions: [{ messageId: "remove", output: "export default class {}" }],
        },
      ],
    },
    {
      code: "/** A store. */\nexport const Store = class {};",
      errors: [
        {
          messageId: "comment",
          suggestions: [{ messageId: "remove", output: "export const Store = class {};" }],
        },
      ],
    },
    {
      code: "register(\n  // A store.\n  class {},\n);",
      errors: [
        {
          messageId: "comment",
          line: 2,
          suggestions: [{ messageId: "remove", output: "register(\n  class {},\n);" }],
        },
      ],
    },
    {
      code: "/** A Postgres store. */\nexport class PostgresStore implements Store {}\n/** A memory store. */\nexport class MemoryStore {}",
      options: [{ ignores: ["!implements"] }],
      errors: [
        {
          messageId: "comment",
          line: 1,
          suggestions: [
            {
              messageId: "remove",
              output:
                "export class PostgresStore implements Store {}\n/** A memory store. */\nexport class MemoryStore {}",
            },
          ],
        },
      ],
    },
    {
      code: "/** A store. */\nexport const Store = class implements Reader {};",
      options: [{ ignores: ["!implements"] }],
      errors: [
        {
          messageId: "comment",
          suggestions: [
            { messageId: "remove", output: "export const Store = class implements Reader {};" },
          ],
        },
      ],
    },
    {
      code: "/** A store. */\nclass Store {}\n/** A cache. */\nexport class Cache {}",
      options: [{ ignores: ["exported"] }],
      errors: [
        {
          messageId: "comment",
          line: 1,
          suggestions: [
            {
              messageId: "remove",
              output: "class Store {}\n/** A cache. */\nexport class Cache {}",
            },
          ],
        },
      ],
    },
    {
      code: "/** A store. */\nexport class Store {}\n/** A reader. */\nclass PostgresReader implements Reader {}\n/** A cache. */\nclass Cache {}",
      options: [{ ignores: ["exported", "implements"] }],
      errors: [
        {
          messageId: "comment",
          line: 5,
          suggestions: [
            {
              messageId: "remove",
              output:
                "/** A store. */\nexport class Store {}\n/** A reader. */\nclass PostgresReader implements Reader {}\nclass Cache {}",
            },
          ],
        },
      ],
    },
  ],
});
