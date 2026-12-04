import { createServer, type IncomingMessage, type Server } from "node:http";
import { afterEach, assert, beforeEach, describe, expect, it } from "vitest";
import {
  createRestGitHubClient,
  GitHubRequestError,
  type GitHubClient,
} from "../src/github-client.js";

interface RecordedRequest {
  method: string;
  url: string;
  authorization: string | undefined;
  body: unknown;
}

type Responder = (request: RecordedRequest) => { status: number; body?: unknown };

let server: Server;
let requests: RecordedRequest[];
let respond: Responder;
let client: GitHubClient;

const readBody = async (request: IncomingMessage): Promise<unknown> => {
  const chunks: Buffer[] = [];
  for await (const chunk of request) {
    chunks.push(Buffer.from(chunk));
  }
  const text = Buffer.concat(chunks).toString("utf8");
  return text === "" ? undefined : JSON.parse(text);
};

beforeEach(async () => {
  requests = [];
  respond = () => ({ status: 200, body: {} });
  server = createServer(async (request, response) => {
    const recorded = {
      method: request.method ?? "",
      url: request.url ?? "",
      authorization: request.headers.authorization,
      body: await readBody(request),
    };
    requests.push(recorded);
    const reply = respond(recorded);
    response.writeHead(reply.status, { "Content-Type": "application/json" });
    response.end(reply.body === undefined ? "" : JSON.stringify(reply.body));
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  assert(typeof address === "object" && address !== null, "the server has no port");
  const { port } = address;
  client = createRestGitHubClient({
    repository: { owner: "octo", name: "repo", apiUrl: `http://127.0.0.1:${port}` },
    token: "secret",
  });
});

afterEach(async () => {
  await new Promise<void>((resolve) => server.close(() => resolve()));
});

describe("createRestGitHubClient", () => {
  it("lists comments across pages", async () => {
    const firstPage = Array.from({ length: 100 }, (_, index) => ({ id: index + 1, body: "a" }));
    respond = (request) => ({
      status: 200,
      body: request.url.endsWith("&page=1") ? firstPage : [{ id: 101, body: "b" }],
    });

    const comments = await client.listIssueComments(5);

    expect(comments).toHaveLength(101);
    expect(requests.map((request) => request.url)).toEqual([
      "/repos/octo/repo/issues/5/comments?per_page=100&page=1",
      "/repos/octo/repo/issues/5/comments?per_page=100&page=2",
    ]);
    expect(requests[0]?.authorization).toBe("Bearer secret");
  });

  it("reads each comment's author", async () => {
    respond = () => ({
      status: 200,
      body: [
        { id: 1, body: "a", user: { login: "github-actions[bot]", type: "Bot" } },
        { id: 2, body: "b", user: null },
      ],
    });

    const comments = await client.listIssueComments(5);

    expect(comments.map((comment) => comment.author)).toEqual([
      { login: "github-actions[bot]", type: "Bot" },
      undefined,
    ]);
  });

  it("finds the token's login, or undefined when the token is an installation token", async () => {
    respond = () => ({ status: 200, body: { login: "octocat" } });
    expect(await client.findAuthenticatedLogin()).toBe("octocat");

    respond = () => ({ status: 403, body: { message: "Resource not accessible by integration" } });
    expect(await client.findAuthenticatedLogin()).toBeUndefined();
    expect(requests.map((request) => request.url)).toEqual(["/user", "/user"]);
  });

  it("reads whether a branch is protected", async () => {
    respond = (request) =>
      request.url.endsWith("/branches/main")
        ? { status: 200, body: { name: "main", protected: true } }
        : { status: 404, body: { message: "Branch not found" } };

    expect(await client.isProtectedBranch("main")).toBe(true);
    expect(await client.isProtectedBranch("eslint-ratchet/prune")).toBe(false);
    expect(requests.map((request) => request.url)).toEqual([
      "/repos/octo/repo/branches/main",
      "/repos/octo/repo/branches/eslint-ratchet/prune",
    ]);
  });

  it("creates and updates comments", async () => {
    await client.createIssueComment(5, "new");
    await client.updateIssueComment(42, "changed");

    expect(requests).toEqual([
      expect.objectContaining({
        method: "POST",
        url: "/repos/octo/repo/issues/5/comments",
        body: { body: "new" },
      }),
      expect.objectContaining({
        method: "PATCH",
        url: "/repos/octo/repo/issues/comments/42",
        body: { body: "changed" },
      }),
    ]);
  });

  it("throws the response status when a request is refused", async () => {
    respond = () => ({ status: 403, body: { message: "Resource not accessible by integration" } });

    const error: unknown = await client
      .createIssueComment(5, "new")
      .catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(GitHubRequestError);
    expect(error).toHaveProperty("status", 403);
  });

  it("finds a branch, or returns undefined when it does not exist", async () => {
    respond = (request) =>
      request.url.endsWith("/heads/known")
        ? { status: 200, body: { object: { sha: "abc" } } }
        : { status: 404, body: { message: "Not Found" } };

    expect(await client.findBranchSha("known")).toBe("abc");
    expect(await client.findBranchSha("missing")).toBeUndefined();
    expect(requests.map((request) => request.url)).toEqual([
      "/repos/octo/repo/git/ref/heads/known",
      "/repos/octo/repo/git/ref/heads/missing",
    ]);
  });

  it("creates and force-resets branches", async () => {
    await client.createBranch("prune/branch", "abc");
    await client.resetBranch("prune/branch", "def");

    expect(requests).toEqual([
      expect.objectContaining({
        method: "POST",
        url: "/repos/octo/repo/git/refs",
        body: { ref: "refs/heads/prune/branch", sha: "abc" },
      }),
      expect.objectContaining({
        method: "PATCH",
        url: "/repos/octo/repo/git/refs/heads/prune/branch",
        body: { sha: "def", force: true },
      }),
    ]);
  });

  it("commits a file with its content in base64", async () => {
    await client.updateFile({
      path: "app/eslint-suppressions.json",
      branch: "prune",
      content: "{}",
      blobSha: "blob",
      message: "Prune",
    });

    expect(requests[0]).toEqual(
      expect.objectContaining({
        method: "PUT",
        url: "/repos/octo/repo/contents/app/eslint-suppressions.json",
        body: { message: "Prune", content: "e30=", sha: "blob", branch: "prune" },
      }),
    );
  });

  it("finds an open pull request by head and base, and creates one", async () => {
    respond = (request) =>
      request.method === "GET"
        ? { status: 200, body: [] }
        : { status: 201, body: { number: 8, html_url: "https://example.test/pull/8" } };

    expect(await client.findOpenPullRequest("prune", "main")).toBeUndefined();
    expect(
      await client.createPullRequest({ head: "prune", base: "main", title: "Prune", body: "" }),
    ).toEqual({ number: 8, url: "https://example.test/pull/8" });
    expect(requests[0]?.url).toBe("/repos/octo/repo/pulls?state=open&head=octo%3Aprune&base=main");
  });
});
