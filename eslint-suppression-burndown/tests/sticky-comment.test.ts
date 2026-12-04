import { describe, expect, it } from "vitest";
import { isOwnComment, upsertStickyComment } from "../src/sticky-comment.js";
import { createInMemoryGitHub } from "./in-memory-github-client.js";

const MARKER = "<!-- marker -->";

describe("isOwnComment", () => {
  it.each([
    ["a comment that starts with the marker", `${MARKER}\nReport`, true],
    ["a comment without the marker", "Hi", false],
    ["a comment that quotes the marker", `Quoting ${MARKER}`, false],
  ])("is %s", (_name, body, expected) => {
    expect(isOwnComment({ id: 1, body }, MARKER)).toBe(expected);
  });
});

describe("upsertStickyComment", () => {
  it("creates a comment when none starts with the marker", async () => {
    const github = createInMemoryGitHub();
    github.comments.push({ id: 1, body: `Quoting ${MARKER}` });

    const result = await upsertStickyComment(github.client, 3, MARKER, `${MARKER}\nFirst`);

    expect(result).toBe("created");
    expect(github.comments.map((comment) => comment.body)).toEqual([
      `Quoting ${MARKER}`,
      `${MARKER}\nFirst`,
    ]);
  });

  it("updates the comment that starts with the marker", async () => {
    const github = createInMemoryGitHub();
    github.comments.push({ id: 1, body: "Looks good" }, { id: 2, body: `${MARKER}\nFirst` });

    const result = await upsertStickyComment(github.client, 3, MARKER, `${MARKER}\nSecond`);

    expect(result).toBe("updated");
    expect(github.comments[1]).toEqual({ id: 2, body: `${MARKER}\nSecond` });
  });
});
