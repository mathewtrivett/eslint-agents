import { RuleTester } from "@typescript-eslint/rule-tester";
import * as espree from "espree";

import { noFileHeaderComments } from "../src/rules/no-file-header-comments.js";
import { noImplementationComments } from "../src/rules/no-implementation-comments.js";
import { noInternalComments } from "../src/rules/no-internal-comments.js";
import { noStatementComments } from "../src/rules/no-statement-comments.js";
import { noTrailingComments } from "../src/rules/no-trailing-comments.js";
import "./rule-tester.js";

const javascriptTester = new RuleTester({
  languageOptions: { parser: espree },
  linterOptions: { reportUnusedDisableDirectives: "off" },
});

const classes = [
  "/** A store. */",
  "class Store {",
  "  /** Reads. */",
  "  read() { return 1; }",
  "}",
  "/** A cache. */",
  "export class Cache {",
  "  /** Gets. */",
  "  get() {}",
  "}",
  "export { Store };",
].join("\n");

javascriptTester.run("no-internal-comments (JavaScript)", noInternalComments, {
  valid: [classes, "/** Adds. */\nexport function add() {}"],
  invalid: [
    {
      code: "/** A store. */\nclass Store {\n  /** Reads. */\n  read() {}\n}",
      errors: [{ messageId: "internal" }, { messageId: "internalMember" }],
    },
  ],
});

javascriptTester.run("no-implementation-comments (JavaScript)", noImplementationComments, {
  valid: [classes],
  invalid: [],
});

javascriptTester.run("no-file-header-comments (JavaScript)", noFileHeaderComments, {
  valid: [classes],
  invalid: [{ code: "// header\nexport const a = 1;", errors: [{ messageId: "fileHeader" }] }],
});

javascriptTester.run("no-statement-comments (JavaScript)", noStatementComments, {
  valid: [classes],
  invalid: [{ code: "function f() {\n  // narration\n}", errors: [{ messageId: "statement" }] }],
});

javascriptTester.run("no-trailing-comments (JavaScript)", noTrailingComments, {
  valid: [classes],
  invalid: [{ code: "const a = 1; // why", errors: [{ messageId: "trailing" }] }],
});
