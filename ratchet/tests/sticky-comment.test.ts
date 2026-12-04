import { describe, expect, it } from "vitest";
import { upsertStickyComment } from "../src/sticky-comment.js";
import { createInMemoryGitHub } from "./in-memory-github-client.js";

const MARKER = "<!-- marker -->";

describe("upsertStickyComment", () => {
  it("creates a comment when none has the marker", async () => {
    const github = createInMemoryGitHub();
    github.comments.push({ id: 1, body: "Looks good" });

    const result = await upsertStickyComment(github.client, 3, MARKER, `${MARKER}\nFirst`);

    expect(result).toBe("created");
    expect(github.comments.map((comment) => comment.body)).toEqual([
      "Looks good",
      `${MARKER}\nFirst`,
    ]);
  });

  it("updates the comment that has the marker", async () => {
    const github = createInMemoryGitHub();
    github.comments.push({ id: 1, body: "Looks good" }, { id: 2, body: `${MARKER}\nFirst` });

    const result = await upsertStickyComment(github.client, 3, MARKER, `${MARKER}\nSecond`);

    expect(result).toBe("updated");
    expect(github.comments).toEqual([
      { id: 1, body: "Looks good" },
      { id: 2, body: `${MARKER}\nSecond` },
    ]);
  });
});
