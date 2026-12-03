import { noClassComments } from "../../src/rules/no-class-comments.js";
import { ruleTester } from "../rule-tester.js";

ruleTester.run("no-class-comments", noClassComments, {
  valid: [
    "class Store {}",
    { code: "/** A store. */\nexport class Store {}", options: [{ exported: false }] },
    { code: "/** A store. */\nexport class Store {}", options: [{ implements: true }] },
    {
      code: "/** A store. */\nexport class PostgresStore implements Store {}",
      options: [{ implements: false }],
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
      options: [{ implements: true }],
      errors: [{ messageId: "comment", line: 1 }],
    },
    {
      code: "/** A store. */\nexport const Store = class implements Reader {};",
      options: [{ implements: true }],
      errors: [{ messageId: "comment" }],
    },
    {
      code: "/** A store. */\nclass Store {}\n/** A cache. */\nexport class Cache {}",
      options: [{ exported: false }],
      errors: [{ messageId: "comment", line: 1 }],
    },
  ],
});
