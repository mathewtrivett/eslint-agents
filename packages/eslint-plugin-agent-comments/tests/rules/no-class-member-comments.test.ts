import { noClassMemberComments } from "../../src/rules/no-class-member-comments.js";
import { ruleTester } from "../rule-tester.js";

const store = [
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
  "  /** Reads. */",
  "  read() {}",
  "  /** The size. */",
  "  get size() { return 0; }",
  "}",
].join("\n");

ruleTester.run("no-class-member-comments", noClassMemberComments, {
  valid: [
    "class Store {\n  read() {}\n}",
    {
      code: "class Store {\n  /** Reads. */\n  read() {}\n}\nexport default Store;",
      options: [{ exclude: ["exported"] }],
    },
    {
      code: "export class Store {\n  /** Reads. */\n  read() {}\n}",
      options: [{ exclude: ["withoutInterface"] }],
    },
  ],
  invalid: [
    {
      code: store,
      errors: [2, 4, 6, 8, 10, 12, 14].map((line) => ({ messageId: "comment" as const, line })),
    },
    {
      code: store,
      options: [{ exclude: ["withoutInterface", "protected", "private", "static", "constructor"] }],
      errors: [12, 14].map((line) => ({ messageId: "comment" as const, line })),
    },
    {
      code: store,
      options: [{ exclude: ["instance"] }],
      errors: [{ messageId: "comment", line: 4 }],
    },
    {
      code: store,
      options: [{ exclude: ["public"] }],
      errors: [6, 8, 10].map((line) => ({ messageId: "comment" as const, line })),
    },
    {
      code: store,
      options: [{ exclude: ["method", "get", "set", "property"] }],
      errors: [{ messageId: "comment", line: 2 }],
    },
    {
      code: "export const store = class implements Store {\n  // Reads.\n  read() {}\n};",
      options: [{ exclude: ["withoutInterface"] }],
      errors: [{ messageId: "comment", line: 2 }],
    },
    {
      code: "class Store {\n  /** Reads. */\n  read() {}\n}\nexport class Cache {\n  /** Gets. */\n  get() {}\n}",
      options: [{ exclude: ["exported"] }],
      errors: [{ messageId: "comment", line: 2 }],
    },
    {
      code: "export const Store = class {\n  /** Reads. */\n  read() {}\n};\nconst Cache = class {\n  /** Gets. */\n  get() {}\n};",
      options: [{ exclude: ["notExported"] }],
      errors: [{ messageId: "comment", line: 2 }],
    },
    {
      code: "abstract class Base {\n  /** Runs. */\n  abstract run(): void;\n}",
      errors: [{ messageId: "comment", line: 2 }],
    },
    {
      code: "class Store {\n  /** Reads. */\n  @cached()\n  read() {}\n}",
      errors: [{ messageId: "comment", line: 2 }],
    },
  ],
});
