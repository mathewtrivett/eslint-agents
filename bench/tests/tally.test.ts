import { describe, expect, it } from "vitest";

import { categoriseComments, commentText, tallyComments } from "../src/tally.js";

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
    expect(comments).toEqual([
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
    expect(Object.fromEntries(tallies)).toEqual({
      statement: { comments: 2, lines: 3, characters: 22 },
      trailing: { comments: 0, lines: 0, characters: 0 },
    });
  });
});
