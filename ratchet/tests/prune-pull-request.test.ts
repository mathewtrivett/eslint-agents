import { describe, expect, it } from "vitest";
import { openPrunePullRequest, type PruneRequest } from "../src/prune-pull-request.js";
import { createInMemoryGitHub } from "./in-memory-github-client.js";

const request: PruneRequest = {
  branch: "eslint-ratchet/prune-suppressions",
  baseBranch: "main",
  baseSha: "head123",
  path: "app/eslint-suppressions.json",
  blobSha: "blob123",
  content: "{}",
  changes: [{ rule: "no-console", base: 3, head: 1 }],
};

describe("openPrunePullRequest", () => {
  it("creates the branch, commits the file and opens a pull request", async () => {
    const github = createInMemoryGitHub();

    const pullRequest = await openPrunePullRequest(github.client, request);

    expect(github.branches.get(request.branch)).toBe("head123");
    expect(github.fileUpdates).toEqual([
      {
        path: "app/eslint-suppressions.json",
        branch: request.branch,
        content: "{}",
        blobSha: "blob123",
        message: "Prune ESLint suppressions",
      },
    ]);
    expect(pullRequest.number).toBe(1);
    expect(github.pullRequests[0]?.body).toContain("| `no-console` | 3 | 1 |");
  });

  it("resets an existing branch and reuses its open pull request", async () => {
    const github = createInMemoryGitHub();
    github.branches.set(request.branch, "old123");
    await openPrunePullRequest(github.client, { ...request, baseSha: "old123" });

    const pullRequest = await openPrunePullRequest(github.client, request);

    expect(github.branches.get(request.branch)).toBe("head123");
    expect(github.pullRequests).toHaveLength(1);
    expect(pullRequest.number).toBe(1);
  });
});
