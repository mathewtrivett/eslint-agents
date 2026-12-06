import { noClassMemberComments } from "../../src/rules/no-class-member-comments.js";
import { ruleTester } from "eslint-agents-kit/testing";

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
      options: [{ ignores: ["exported"] }],
    },
    {
      code: "export class Store {\n  /** Reads. */\n  read() {}\n}",
      options: [{ ignores: ["!implements"] }],
    },
  ],
  invalid: [
    {
      code: store,
      errors: [
        {
          messageId: "comment",
          line: 2,
          suggestions: [
            {
              messageId: "remove",
              output:
                "export class PostgresStore implements Store {\n  constructor() {}\n  /** Shared pool. */\n  static pool = 1;\n  /** Connects. */\n  private connect() {}\n  /** Retries. */\n  protected retry() {}\n  /** Cache. */\n  #cache = new Map();\n  /** Reads. */\n  read() {}\n  /** The size. */\n  get size() { return 0; }\n}",
            },
          ],
        },
        {
          messageId: "comment",
          line: 4,
          suggestions: [
            {
              messageId: "remove",
              output:
                "export class PostgresStore implements Store {\n  /** Builds the store. */\n  constructor() {}\n  static pool = 1;\n  /** Connects. */\n  private connect() {}\n  /** Retries. */\n  protected retry() {}\n  /** Cache. */\n  #cache = new Map();\n  /** Reads. */\n  read() {}\n  /** The size. */\n  get size() { return 0; }\n}",
            },
          ],
        },
        {
          messageId: "comment",
          line: 6,
          suggestions: [
            {
              messageId: "remove",
              output:
                "export class PostgresStore implements Store {\n  /** Builds the store. */\n  constructor() {}\n  /** Shared pool. */\n  static pool = 1;\n  private connect() {}\n  /** Retries. */\n  protected retry() {}\n  /** Cache. */\n  #cache = new Map();\n  /** Reads. */\n  read() {}\n  /** The size. */\n  get size() { return 0; }\n}",
            },
          ],
        },
        {
          messageId: "comment",
          line: 8,
          suggestions: [
            {
              messageId: "remove",
              output:
                "export class PostgresStore implements Store {\n  /** Builds the store. */\n  constructor() {}\n  /** Shared pool. */\n  static pool = 1;\n  /** Connects. */\n  private connect() {}\n  protected retry() {}\n  /** Cache. */\n  #cache = new Map();\n  /** Reads. */\n  read() {}\n  /** The size. */\n  get size() { return 0; }\n}",
            },
          ],
        },
        {
          messageId: "comment",
          line: 10,
          suggestions: [
            {
              messageId: "remove",
              output:
                "export class PostgresStore implements Store {\n  /** Builds the store. */\n  constructor() {}\n  /** Shared pool. */\n  static pool = 1;\n  /** Connects. */\n  private connect() {}\n  /** Retries. */\n  protected retry() {}\n  #cache = new Map();\n  /** Reads. */\n  read() {}\n  /** The size. */\n  get size() { return 0; }\n}",
            },
          ],
        },
        {
          messageId: "comment",
          line: 12,
          suggestions: [
            {
              messageId: "remove",
              output:
                "export class PostgresStore implements Store {\n  /** Builds the store. */\n  constructor() {}\n  /** Shared pool. */\n  static pool = 1;\n  /** Connects. */\n  private connect() {}\n  /** Retries. */\n  protected retry() {}\n  /** Cache. */\n  #cache = new Map();\n  read() {}\n  /** The size. */\n  get size() { return 0; }\n}",
            },
          ],
        },
        {
          messageId: "comment",
          line: 14,
          suggestions: [
            {
              messageId: "remove",
              output:
                "export class PostgresStore implements Store {\n  /** Builds the store. */\n  constructor() {}\n  /** Shared pool. */\n  static pool = 1;\n  /** Connects. */\n  private connect() {}\n  /** Retries. */\n  protected retry() {}\n  /** Cache. */\n  #cache = new Map();\n  /** Reads. */\n  read() {}\n  get size() { return 0; }\n}",
            },
          ],
        },
      ],
    },
    {
      code: store,
      options: [{ ignores: ["!implements", "protected", "private", "static", "constructor"] }],
      errors: [
        {
          messageId: "comment",
          line: 12,
          suggestions: [
            {
              messageId: "remove",
              output:
                "export class PostgresStore implements Store {\n  /** Builds the store. */\n  constructor() {}\n  /** Shared pool. */\n  static pool = 1;\n  /** Connects. */\n  private connect() {}\n  /** Retries. */\n  protected retry() {}\n  /** Cache. */\n  #cache = new Map();\n  read() {}\n  /** The size. */\n  get size() { return 0; }\n}",
            },
          ],
        },
        {
          messageId: "comment",
          line: 14,
          suggestions: [
            {
              messageId: "remove",
              output:
                "export class PostgresStore implements Store {\n  /** Builds the store. */\n  constructor() {}\n  /** Shared pool. */\n  static pool = 1;\n  /** Connects. */\n  private connect() {}\n  /** Retries. */\n  protected retry() {}\n  /** Cache. */\n  #cache = new Map();\n  /** Reads. */\n  read() {}\n  get size() { return 0; }\n}",
            },
          ],
        },
      ],
    },
    {
      code: store,
      options: [{ ignores: ["!static"] }],
      errors: [
        {
          messageId: "comment",
          line: 4,
          suggestions: [
            {
              messageId: "remove",
              output:
                "export class PostgresStore implements Store {\n  /** Builds the store. */\n  constructor() {}\n  static pool = 1;\n  /** Connects. */\n  private connect() {}\n  /** Retries. */\n  protected retry() {}\n  /** Cache. */\n  #cache = new Map();\n  /** Reads. */\n  read() {}\n  /** The size. */\n  get size() { return 0; }\n}",
            },
          ],
        },
      ],
    },
    {
      code: store,
      options: [{ ignores: ["public"] }],
      errors: [
        {
          messageId: "comment",
          line: 6,
          suggestions: [
            {
              messageId: "remove",
              output:
                "export class PostgresStore implements Store {\n  /** Builds the store. */\n  constructor() {}\n  /** Shared pool. */\n  static pool = 1;\n  private connect() {}\n  /** Retries. */\n  protected retry() {}\n  /** Cache. */\n  #cache = new Map();\n  /** Reads. */\n  read() {}\n  /** The size. */\n  get size() { return 0; }\n}",
            },
          ],
        },
        {
          messageId: "comment",
          line: 8,
          suggestions: [
            {
              messageId: "remove",
              output:
                "export class PostgresStore implements Store {\n  /** Builds the store. */\n  constructor() {}\n  /** Shared pool. */\n  static pool = 1;\n  /** Connects. */\n  private connect() {}\n  protected retry() {}\n  /** Cache. */\n  #cache = new Map();\n  /** Reads. */\n  read() {}\n  /** The size. */\n  get size() { return 0; }\n}",
            },
          ],
        },
        {
          messageId: "comment",
          line: 10,
          suggestions: [
            {
              messageId: "remove",
              output:
                "export class PostgresStore implements Store {\n  /** Builds the store. */\n  constructor() {}\n  /** Shared pool. */\n  static pool = 1;\n  /** Connects. */\n  private connect() {}\n  /** Retries. */\n  protected retry() {}\n  #cache = new Map();\n  /** Reads. */\n  read() {}\n  /** The size. */\n  get size() { return 0; }\n}",
            },
          ],
        },
      ],
    },
    {
      code: store,
      options: [{ ignores: ["!constructor"] }],
      errors: [
        {
          messageId: "comment",
          line: 2,
          suggestions: [
            {
              messageId: "remove",
              output:
                "export class PostgresStore implements Store {\n  constructor() {}\n  /** Shared pool. */\n  static pool = 1;\n  /** Connects. */\n  private connect() {}\n  /** Retries. */\n  protected retry() {}\n  /** Cache. */\n  #cache = new Map();\n  /** Reads. */\n  read() {}\n  /** The size. */\n  get size() { return 0; }\n}",
            },
          ],
        },
      ],
    },
    {
      code: "export const store = class implements Store {\n  // Reads.\n  read() {}\n};",
      options: [{ ignores: ["!implements"] }],
      errors: [
        {
          messageId: "comment",
          line: 2,
          suggestions: [
            {
              messageId: "remove",
              output: "export const store = class implements Store {\n  read() {}\n};",
            },
          ],
        },
      ],
    },
    {
      code: "class Store {\n  /** Reads. */\n  read() {}\n}\nexport class Cache {\n  /** Gets. */\n  get() {}\n}",
      options: [{ ignores: ["exported"] }],
      errors: [
        {
          messageId: "comment",
          line: 2,
          suggestions: [
            {
              messageId: "remove",
              output:
                "class Store {\n  read() {}\n}\nexport class Cache {\n  /** Gets. */\n  get() {}\n}",
            },
          ],
        },
      ],
    },
    {
      code: "export const Store = class {\n  /** Reads. */\n  read() {}\n};\nconst Cache = class {\n  /** Gets. */\n  get() {}\n};",
      options: [{ ignores: ["!exported"] }],
      errors: [
        {
          messageId: "comment",
          line: 2,
          suggestions: [
            {
              messageId: "remove",
              output:
                "export const Store = class {\n  read() {}\n};\nconst Cache = class {\n  /** Gets. */\n  get() {}\n};",
            },
          ],
        },
      ],
    },
    {
      code: "abstract class Base {\n  /** Runs. */\n  abstract run(): void;\n}",
      errors: [
        {
          messageId: "comment",
          line: 2,
          suggestions: [
            { messageId: "remove", output: "abstract class Base {\n  abstract run(): void;\n}" },
          ],
        },
      ],
    },
    {
      code: "class Store {\n  /** Reads. */\n  @cached()\n  read() {}\n}",
      errors: [
        {
          messageId: "comment",
          line: 2,
          suggestions: [
            { messageId: "remove", output: "class Store {\n  @cached()\n  read() {}\n}" },
          ],
        },
      ],
    },
  ],
});
