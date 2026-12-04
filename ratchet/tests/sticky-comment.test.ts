import { describe, expect, it } from "vitest";
import { isOwnComment, upsertStickyComment } from "../src/sticky-comment.js";
import { ACTIONS_BOT, createInMemoryGitHub } from "./in-memory-github-client.js";

const MARKER = "<!-- marker -->";

const PERSON = { login: "octocat", type: "User" };

describe("isOwnComment", () => {
  it.each([
    ["a bot's comment with the marker", { body: MARKER, author: ACTIONS_BOT }, true],
    ["a bot's comment without the marker", { body: "Hi", author: ACTIONS_BOT }, false],
    ["a person's comment that quotes the marker", { body: MARKER, author: PERSON }, false],
    ["a comment with no author", { body: MARKER, author: undefined }, false],
  ])("is %s: %o", (_name, comment, expected) => {
    expect(isOwnComment({ id: 1, ...comment }, MARKER)).toBe(expected);
  });
});

describe("upsertStickyComment", () => {
  it("creates a comment when none of its own has the marker", async () => {
    const github = createInMemoryGitHub();
    github.comments.push({ id: 1, body: `Quoting ${MARKER}`, author: PERSON });

    const result = await upsertStickyComment(github.client, 3, MARKER, `${MARKER}\nFirst`);

    expect(result).toBe("created");
    expect(github.comments.map((comment) => comment.body)).toEqual([
      `Quoting ${MARKER}`,
      `${MARKER}\nFirst`,
    ]);
  });

  it("updates its own comment that has the marker", async () => {
    const github = createInMemoryGitHub();
    github.comments.push(
      { id: 1, body: "Looks good", author: PERSON },
      { id: 2, body: `${MARKER}\nFirst`, author: ACTIONS_BOT },
    );

    const result = await upsertStickyComment(github.client, 3, MARKER, `${MARKER}\nSecond`);

    expect(result).toBe("updated");
    expect(github.comments[1]).toEqual({ id: 2, body: `${MARKER}\nSecond`, author: ACTIONS_BOT });
  });
});
