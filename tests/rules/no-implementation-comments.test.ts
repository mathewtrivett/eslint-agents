import { noImplementationComments } from "../../src/rules/no-implementation-comments.js";
import { ruleTester } from "../rule-tester.js";

ruleTester.run("no-implementation-comments", noImplementationComments, {
  valid: [
    "/** A store. */\nexport class Store {\n  /** Reads. */\n  read() {}\n}",
    [
      "export class PostgresStore implements Store {",
      "  /** Builds the store. */",
      "  constructor() {}",
      "  /** Shared pool. */",
      "  static pool = 1;",
      "  /** Connects. */",
      "  private connect() {}",
      "  /** Retries. */",
      "  protected retry() {}",
      "  /** Cache. */",
      "  #cache = new Map();",
      "  read() {}",
      "}",
    ].join("\n"),
    {
      code: "/** A store. */\nexport class PostgresStore implements Store {}",
      options: [{ commentTypes: ["line"] }],
    },
  ],
  invalid: [
    {
      code: "/** A Postgres store. */\nexport class PostgresStore implements Store {}",
      errors: [{ messageId: "implementationClass" }],
    },
    {
      code: "export class PostgresStore implements Store {\n  /** Reads a row. */\n  read() {}\n}",
      errors: [{ messageId: "implementationMember", line: 2 }],
    },
    {
      code: 'export class PostgresStore implements Store {\n  /** The table. */\n  public table = "rows";\n}',
      errors: [{ messageId: "implementationMember", line: 2 }],
    },
    {
      code: "/** Local store. */\nclass LocalStore implements Store {}",
      errors: [{ messageId: "implementationClass" }],
    },
    {
      code: "export const store = class implements Store {\n  /** Reads. */\n  read() {}\n};",
      errors: [{ messageId: "implementationMember" }],
    },
  ],
});
