import type { Repository } from "./event.js";
import { isRecord, readNumber, readString } from "./json.js";

export interface IssueComment {
  id: number;
  body: string;
}

export interface PullRequestLink {
  number: number;
  url: string;
}

export interface FileUpdate {
  path: string;
  branch: string;
  content: string;
  blobSha: string;
  message: string;
}

export interface PullRequestRequest {
  head: string;
  base: string;
  title: string;
  body: string;
}

export interface GitHubClient {
  listIssueComments(issueNumber: number): Promise<IssueComment[]>;
  createIssueComment(issueNumber: number, body: string): Promise<void>;
  updateIssueComment(commentId: number, body: string): Promise<void>;
  findBranchSha(branch: string): Promise<string | undefined>;
  createBranch(branch: string, sha: string): Promise<void>;
  resetBranch(branch: string, sha: string): Promise<void>;
  updateFile(update: FileUpdate): Promise<void>;
  findOpenPullRequest(head: string, base: string): Promise<PullRequestLink | undefined>;
  createPullRequest(request: PullRequestRequest): Promise<PullRequestLink>;
}

export class GitHubRequestError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "GitHubRequestError";
  }
}

export const PERMISSION_DENIED_STATUSES: readonly number[] = [401, 403, 404];

const PAGE_SIZE = 100;

const RESPONSE = "The GitHub API response";

interface RestOptions {
  repository: Repository;
  token: string;
}

const encodePath = (path: string): string => path.split("/").map(encodeURIComponent).join("/");

const toArray = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);

const toIssueComment = (value: unknown): IssueComment => ({
  id: readNumber(value, ["id"], RESPONSE),
  body: isRecord(value) && typeof value.body === "string" ? value.body : "",
});

const toPullRequestLink = (value: unknown): PullRequestLink => ({
  number: readNumber(value, ["number"], RESPONSE),
  url: readString(value, ["html_url"], RESPONSE),
});

export function createRestGitHubClient({ repository, token }: RestOptions): GitHubClient {
  const repositoryUrl = `${repository.apiUrl}/repos/${repository.owner}/${repository.name}`;

  async function request(method: string, path: string, body?: unknown): Promise<unknown> {
    const response = await fetch(`${repositoryUrl}${path}`, {
      method,
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    const text = await response.text();
    if (!response.ok) {
      throw new GitHubRequestError(
        response.status,
        `${method} ${path} returned ${response.status}: ${text}`,
      );
    }
    return text === "" ? undefined : JSON.parse(text);
  }

  async function listIssueComments(issueNumber: number): Promise<IssueComment[]> {
    const comments: IssueComment[] = [];
    for (let page = 1; ; page += 1) {
      const response = await request(
        "GET",
        `/issues/${issueNumber}/comments?per_page=${PAGE_SIZE}&page=${page}`,
      );
      const pageComments = toArray(response).map(toIssueComment);
      comments.push(...pageComments);
      if (pageComments.length < PAGE_SIZE) {
        return comments;
      }
    }
  }

  return {
    listIssueComments,
    async createIssueComment(issueNumber, body) {
      await request("POST", `/issues/${issueNumber}/comments`, { body });
    },
    async updateIssueComment(commentId, body) {
      await request("PATCH", `/issues/comments/${commentId}`, { body });
    },
    async findBranchSha(branch) {
      try {
        const response = await request("GET", `/git/ref/heads/${encodePath(branch)}`);
        return readString(response, ["object", "sha"], RESPONSE);
      } catch (error) {
        if (error instanceof GitHubRequestError && error.status === 404) {
          return undefined;
        }
        throw error;
      }
    },
    async createBranch(branch, sha) {
      await request("POST", "/git/refs", { ref: `refs/heads/${branch}`, sha });
    },
    async resetBranch(branch, sha) {
      await request("PATCH", `/git/refs/heads/${encodePath(branch)}`, { sha, force: true });
    },
    async updateFile({ path, branch, content, blobSha, message }) {
      await request("PUT", `/contents/${encodePath(path)}`, {
        message,
        content: Buffer.from(content, "utf8").toString("base64"),
        sha: blobSha,
        branch,
      });
    },
    async findOpenPullRequest(head, base) {
      const query = new URLSearchParams({
        state: "open",
        head: `${repository.owner}:${head}`,
        base,
      });
      const response = await request("GET", `/pulls?${query.toString()}`);
      const [first] = toArray(response);
      return first === undefined ? undefined : toPullRequestLink(first);
    },
    async createPullRequest(pullRequest) {
      const response = await request("POST", "/pulls", pullRequest);
      return toPullRequestLink(response);
    },
  };
}
