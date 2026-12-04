import { describe, expect, it } from "vitest";
import {
  closeStalePrunePullRequest,
  openPrunePullRequest,
  pruneBranchProblem,
  type PruneRequest,
} from "../src/prune-pull-request.js";
import { createInMemoryGitHub } from "./in-memory-github-client.js";

const request: PruneRequest = {
  branch: "eslint-ratchet/prune-suppressions",
  baseBranch: "main",
  baseSha: "head123",
  path: "app/eslint-suppressions.json",
  blobSha: "blob123",
  content: "{}",
  diff: {
    rules: [{ rule: "no-console", before: 3, after: 1, change: -2 }],
    total: { before: 3, after: 1, change: -2 },
  },
};

describe("pruneBranchProblem", () => {
  it("refuses the default branch", () => {
    expect(pruneBranchProblem("main", "main")).toContain(
      "prune-branch is the default branch, main.",
    );
  });

  it("accepts a branch of its own", () => {
    expect(pruneBranchProblem(request.branch, "main")).toBeUndefined();
  });
});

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
    expect(github.pullRequests[0]?.body).toContain("| `no-console` | 3 | 1 | -2 |");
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

describe("openPrunePullRequest with an open pull request", () => {
  it("updates its body with the new diff", async () => {
    const github = createInMemoryGitHub();
    await openPrunePullRequest(github.client, request);
    const newer = {
      ...request,
      diff: {
        rules: [{ rule: "no-console", before: 3, after: 0, change: -3 }],
        total: { before: 3, after: 0, change: -3 },
      },
    };

    await openPrunePullRequest(github.client, newer);

    expect(github.pullRequests).toHaveLength(1);
    expect(github.pullRequests[0]?.body).toContain("| `no-console` | 3 | 0 | -3 |");
  });
});

describe("closeStalePrunePullRequest", () => {
  it("closes the open prune pull request", async () => {
    const github = createInMemoryGitHub();
    await openPrunePullRequest(github.client, request);

    const closed = await closeStalePrunePullRequest(github.client, request.branch, "main");

    expect(closed?.number).toBe(1);
    expect(github.pullRequests[0]?.state).toBe("closed");
  });

  it("does nothing when no prune pull request is open", async () => {
    const github = createInMemoryGitHub();

    expect(await closeStalePrunePullRequest(github.client, request.branch, "main")).toBeUndefined();
  });
});
