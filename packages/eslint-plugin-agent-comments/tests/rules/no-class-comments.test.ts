import { noClassComments } from "../../src/rules/no-class-comments.js";
import { ruleTester } from "../rule-tester.js";

ruleTester.run("no-class-comments", noClassComments, {
  valid: [
    "class Store {}",
    { code: "/** A store. */\nexport class Store {}", options: [{ exclude: ["exported"] }] },
    {
      code: "/** A store. */\nexport class Store {}",
      options: [{ exclude: ["withoutInterface"] }],
    },
    {
      code: "/** A store. */\nexport class PostgresStore implements Store {}",
      options: [{ exclude: ["withInterface"] }],
    },
  ],
  invalid: [
    { code: "/** A store. */\nexport class Store {}", errors: [{ messageId: "comment" }] },
    { code: "// A store.\nclass Store {}", errors: [{ messageId: "comment" }] },
    {
      code: "/** A store. */\n@injectable()\nexport class Store {}",
      errors: [{ messageId: "comment" }],
    },
    { code: "/** A store. */\nexport default class {}", errors: [{ messageId: "comment" }] },
    { code: "/** A store. */\nexport const Store = class {};", errors: [{ messageId: "comment" }] },
    {
      code: "register(\n  // A store.\n  class {},\n);",
      errors: [{ messageId: "comment", line: 2 }],
    },
    {
      code: "/** A Postgres store. */\nexport class PostgresStore implements Store {}\n/** A memory store. */\nexport class MemoryStore {}",
      options: [{ exclude: ["withoutInterface"] }],
      errors: [{ messageId: "comment", line: 1 }],
    },
    {
      code: "/** A store. */\nexport const Store = class implements Reader {};",
      options: [{ exclude: ["withoutInterface"] }],
      errors: [{ messageId: "comment" }],
    },
    {
      code: "/** A store. */\nclass Store {}\n/** A cache. */\nexport class Cache {}",
      options: [{ exclude: ["exported"] }],
      errors: [{ messageId: "comment", line: 1 }],
    },
    {
      code: "/** A store. */\nexport class Store {}\n/** A reader. */\nclass PostgresReader implements Reader {}\n/** A cache. */\nclass Cache {}",
      options: [{ exclude: ["exported", "withInterface"] }],
      errors: [{ messageId: "comment", line: 5 }],
    },
  ],
});
