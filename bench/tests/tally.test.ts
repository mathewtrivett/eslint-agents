import { describe, expect, it } from "vitest";

import { categoriseComments, commentText, sumTallies, tallyComments } from "../src/tally.js";

const categories = [
  { name: "statement", ruleId: "agent-comments/no-statement-comments" },
  { name: "trailing", ruleId: "agent-comments/no-trailing-comments" },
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
});

describe("categoriseComments", () => {
  it("keeps the messages of category rules that have a location", () => {
    const source = "a; // one\n// two\nb;";
    const comments = categoriseComments(
      source,
      [
        { ruleId: "agent-comments/no-trailing-comments", line: 1, column: 4, endColumn: 10 },
        { ruleId: "agent-comments/no-statement-comments", line: 2, column: 1, endColumn: 7 },
        { ruleId: "no-console", line: 3, column: 1, endColumn: 3 },
        { ruleId: null, line: 1, column: 1 },
        { ruleId: "agent-comments/no-trailing-comments" },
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
    expect(sumTallies(tallies)).toEqual({ comments: 2, lines: 3, characters: 22 });
  });
});
