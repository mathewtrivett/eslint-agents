import { describe, expect, it } from "vitest";
import { countCommentCharacters, listComments } from "../src/comments.js";

describe("listComments", () => {
  it.each([
    ["a line comment", "const a = 1; // one\n", ["// one"]],
    ["a block comment", "/* two */ const a = 1;", ["/* two */"]],
    ["a JSDoc comment", "/**\n * three\n */\nfunction f() {}", ["/**\n * three\n */"]],
    ["an unclosed block comment", "const a = 1; /* open", ["/* open"]],
    ["comment markers in strings", "const url = \"https://a.test\"; const b = '/* no */';", []],
    ["comment markers in a template", "const t = `// no ${a /* yes */} /* no */`;", ["/* yes */"]],
    ["nested templates", "const t = `${`${b}`} // no`; // yes", ["// yes"]],
    ["braces inside a template expression", "const t = `${{ a: 1 }.a} // no`;", []],
    ["a regular expression", "const r = /\\/\\/ no/g; // yes", ["// yes"]],
    ["a regular expression with a class", "const r = /[/]/; // yes", ["// yes"]],
    ["a regular expression after return", "function f() { return /\\/* no/.test(a); }", []],
    ["division", "const half = total / 2; // yes", ["// yes"]],
    ["division after a call", "const x = f(a) / g(b); // yes", ["// yes"]],
  ])("handles %s", (_name, source, comments) => {
    expect(listComments(source)).toEqual(comments);
  });
});

describe("countCommentCharacters", () => {
  it("adds the length of every comment, delimiters included", () => {
    expect(countCommentCharacters("// ab\nconst a = 1; /* c */")).toBe(12);
  });
});
