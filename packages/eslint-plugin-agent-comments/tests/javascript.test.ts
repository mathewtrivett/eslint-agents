import { RuleTester } from "@typescript-eslint/rule-tester";
import * as espree from "espree";

import { noClassComments } from "../src/rules/no-class-comments.js";
import { noClassMemberComments } from "../src/rules/no-class-member-comments.js";
import { noFunctionComments } from "../src/rules/no-function-comments.js";
import { noStatementComments } from "../src/rules/no-statement-comments.js";
import { noVariableComments } from "../src/rules/no-variable-comments.js";
import "./rule-tester.js";

const javascriptTester = new RuleTester({ languageOptions: { parser: espree } });

const code = [
  "/** A store. */",
  "class Store {",
  "  /** Reads. */",
  "  read() { return 1; }",
  "  /** Cache. */",
  "  #cache = 1;",
  "}",
  "/** The limit. */",
  "const limit = 3;",
  "/** Adds. */",
  "function add() {",
  "  // narration",
  "}",
  "export { Store };",
].join("\n");

javascriptTester.run("no-class-comments (JavaScript)", noClassComments, {
  valid: [{ code, options: [{ ignores: ["!implements"] }] }],
  invalid: [
    {
      code,
      options: [{ ignores: ["!exported"] }],
      errors: [
        {
          messageId: "comment",
          line: 1,
          suggestions: [
            {
              messageId: "remove",
              output:
                "class Store {\n  /** Reads. */\n  read() { return 1; }\n  /** Cache. */\n  #cache = 1;\n}\n/** The limit. */\nconst limit = 3;\n/** Adds. */\nfunction add() {\n  // narration\n}\nexport { Store };",
            },
          ],
        },
      ],
    },
  ],
});

javascriptTester.run("no-class-member-comments (JavaScript)", noClassMemberComments, {
  valid: [{ code, options: [{ ignores: ["!implements"] }] }],
  invalid: [
    {
      code,
      options: [{ ignores: ["!private"] }],
      errors: [
        {
          messageId: "comment",
          line: 5,
          suggestions: [
            {
              messageId: "remove",
              output:
                "/** A store. */\nclass Store {\n  /** Reads. */\n  read() { return 1; }\n  #cache = 1;\n}\n/** The limit. */\nconst limit = 3;\n/** Adds. */\nfunction add() {\n  // narration\n}\nexport { Store };",
            },
          ],
        },
      ],
    },
  ],
});

javascriptTester.run("no-variable-comments (JavaScript)", noVariableComments, {
  valid: [],
  invalid: [
    {
      code,
      errors: [
        {
          messageId: "comment",
          line: 8,
          suggestions: [
            {
              messageId: "remove",
              output:
                "/** A store. */\nclass Store {\n  /** Reads. */\n  read() { return 1; }\n  /** Cache. */\n  #cache = 1;\n}\nconst limit = 3;\n/** Adds. */\nfunction add() {\n  // narration\n}\nexport { Store };",
            },
          ],
        },
      ],
    },
  ],
});

javascriptTester.run("no-function-comments (JavaScript)", noFunctionComments, {
  valid: [],
  invalid: [
    {
      code,
      errors: [
        {
          messageId: "comment",
          line: 10,
          suggestions: [
            {
              messageId: "remove",
              output:
                "/** A store. */\nclass Store {\n  /** Reads. */\n  read() { return 1; }\n  /** Cache. */\n  #cache = 1;\n}\n/** The limit. */\nconst limit = 3;\nfunction add() {\n  // narration\n}\nexport { Store };",
            },
          ],
        },
      ],
    },
  ],
});

javascriptTester.run("no-statement-comments (JavaScript)", noStatementComments, {
  valid: [],
  invalid: [
    {
      code,
      output:
        "/** A store. */\nclass Store {\n  /** Reads. */\n  read() { return 1; }\n  /** Cache. */\n  #cache = 1;\n}\n/** The limit. */\nconst limit = 3;\n/** Adds. */\nfunction add() {\n}\nexport { Store };",
      errors: [
        {
          messageId: "comment",
          line: 12,
          suggestions: [
            {
              messageId: "remove",
              output:
                "/** A store. */\nclass Store {\n  /** Reads. */\n  read() { return 1; }\n  /** Cache. */\n  #cache = 1;\n}\n/** The limit. */\nconst limit = 3;\n/** Adds. */\nfunction add() {\n}\nexport { Store };",
            },
          ],
        },
      ],
    },
  ],
});
