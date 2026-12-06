import { describe, expect, it } from "vitest";

import { addedComments, categoriseComments, commentText, tallyComments } from "../src/tally.js";

const STATEMENT = "agent-comments/no-statement-comments";
const TRAILING = "agent-comments/no-trailing-comments";

const categories = [
  { name: "statement", ruleId: STATEMENT },
  { name: "trailing", ruleId: TRAILING },
];

describe("commentText", () => {
  it("slices a comment on one line", () => {
    expect(commentText("x = 1; // one", { line: 1, column: 8, endLine: 1, endColumn: 14 })).toBe(
      "// one",
    );
  });

  it("slices a comment across lines", () => {
    const source = "a;\n  /* one\n  two */ b;";
    expect(commentText(source, { line: 2, column: 3, endLine: 3, endColumn: 9 })).toBe(
      "/* one\n  two */",
    );
  });

  it("slices a comment across CRLF line endings", () => {
    const source = "/* one\r\n two */\r\na;";
    expect(commentText(source, { line: 1, column: 1, endLine: 2, endColumn: 8 })).toBe(
      "/* one\n two */",
    );
  });
});

describe("categoriseComments", () => {
  it("keeps the messages of category rules that have a location", () => {
    const source = "a; // one\n// two\nb;";
    const comments = categoriseComments(
      source,
      [
        { ruleId: TRAILING, line: 1, column: 4, endLine: 1, endColumn: 10 },
        { ruleId: STATEMENT, line: 2, column: 1, endLine: undefined, endColumn: 7 },
        { ruleId: "no-console", line: 3, column: 1, endLine: 3, endColumn: 3 },
        { ruleId: null, line: 1, column: 1, endLine: 1, endColumn: 2 },
        {
          ruleId: TRAILING,
          line: undefined,
          column: undefined,
          endLine: undefined,
          endColumn: undefined,
        },
      ],
      categories,
    );
    expect(comments).toStrictEqual([
      { category: "trailing", text: "// one" },
      { category: "statement", text: "// two" },
    ]);
  });
});

describe("tallyComments", () => {
  it("counts comments, lines and characters, with every category present", () => {
    const tallies = tallyComments(
      [
        { category: "statement", text: "/* one\n two */" },
        { category: "statement", text: "// three" },
      ],
      categories,
    );
    expect(Object.fromEntries(tallies)).toStrictEqual({
      statement: { comments: 2, lines: 3, characters: 22 },
      trailing: { comments: 0, lines: 0, characters: 0 },
    });
  });
});

describe("addedComments", () => {
  it("leaves out each baseline comment once, by its text, whatever its category", () => {
    const run = [
      { category: "function", text: "// kept from the baseline" },
      { category: "statement", text: "// same" },
      { category: "statement", text: "// same" },
      { category: "trailing", text: "// new" },
    ];
    const baseline = [
      { category: "statement", text: "// kept from the baseline" },
      { category: "statement", text: "// same" },
    ];
    expect(addedComments(run, baseline)).toStrictEqual([
      { category: "statement", text: "// same" },
      { category: "trailing", text: "// new" },
    ]);
  });

  it("matches a block comment whose lines were indented again", () => {
    const run = [{ category: "function", text: "/**\n     * Adds.\n     */" }];
    const baseline = [{ category: "function", text: "/**\n * Adds.\n */" }];
    expect(addedComments(run, baseline)).toStrictEqual([]);
  });

  it("counts an edited comment as added", () => {
    const run = [{ category: "statement", text: "// two" }];
    const baseline = [{ category: "statement", text: "// one" }];
    expect(addedComments(run, baseline)).toStrictEqual(run);
  });
});
