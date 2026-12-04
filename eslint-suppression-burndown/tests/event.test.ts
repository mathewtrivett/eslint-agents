import { describe, expect, it } from "vitest";
import { isPushToDefaultBranch, parseEvent, readRepository } from "../src/event.js";

const environment = {
  GITHUB_SHA: "abc123",
  GITHUB_REPOSITORY: "octo/repo",
  GITHUB_API_URL: "https://api.example.test",
};

describe("parseEvent", () => {
  it("reads a pull request's number and base commit", () => {
    const payload = { pull_request: { number: 12, base: { sha: "base123" } } };
    expect(parseEvent("pull_request", payload, environment)).toEqual({
      kind: "pull_request",
      number: 12,
      baseSha: "base123",
    });
  });

  it("reads a push's ref, commit and default branch", () => {
    const payload = { ref: "refs/heads/main", repository: { default_branch: "main" } };
    expect(parseEvent("push", payload, environment)).toEqual({
      kind: "push",
      ref: "refs/heads/main",
      sha: "abc123",
      defaultBranch: "main",
    });
  });

  it("keeps other events by name", () => {
    expect(parseEvent("workflow_dispatch", {}, environment)).toEqual({
      kind: "other",
      name: "workflow_dispatch",
    });
  });

  it("names the missing field", () => {
    expect(() => parseEvent("pull_request", { pull_request: {} }, environment)).toThrow(
      'The event payload has no "pull_request.number".',
    );
  });
});

describe("isPushToDefaultBranch", () => {
  it.each([
    ["refs/heads/main", true],
    ["refs/heads/feature", false],
    ["refs/tags/v1", false],
  ])("is %s for %s", (ref, expected) => {
    expect(isPushToDefaultBranch({ kind: "push", ref, sha: "abc123", defaultBranch: "main" })).toBe(
      expected,
    );
  });
});

describe("readRepository", () => {
  it("splits the owner and name", () => {
    expect(readRepository(environment)).toEqual({
      owner: "octo",
      name: "repo",
      apiUrl: "https://api.example.test",
    });
  });
});
