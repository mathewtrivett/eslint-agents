import type { Repository } from "./event.js";
import { isRecord, readNumber, readPath, readString } from "./json.js";

export interface CommentAuthor {
  login: string;
  type: string;
}

export interface IssueComment {
  id: number;
  body: string;
  author: CommentAuthor | undefined;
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
  findAuthenticatedLogin(): Promise<string | undefined>;
  listIssueComments(issueNumber: number): Promise<IssueComment[]>;
  createIssueComment(issueNumber: number, body: string): Promise<void>;
  updateIssueComment(commentId: number, body: string): Promise<void>;
  findBranchSha(branch: string): Promise<string | undefined>;
  isProtectedBranch(branch: string): Promise<boolean>;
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

const NOT_FOUND_STATUSES: readonly number[] = [404];

const PAGE_SIZE = 100;

const RESPONSE = "The GitHub API response";

interface RestOptions {
  repository: Repository;
  token: string;
}

const encodePath = (path: string): string => path.split("/").map(encodeURIComponent).join("/");

const toArray = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);

const toAuthor = (value: unknown): CommentAuthor | undefined => {
  const login = readPath(value, ["login"]);
  const type = readPath(value, ["type"]);
  return typeof login === "string" && typeof type === "string" ? { login, type } : undefined;
};

const toIssueComment = (value: unknown): IssueComment => ({
  id: readNumber(value, ["id"], RESPONSE),
  body: isRecord(value) && typeof value.body === "string" ? value.body : "",
  author: toAuthor(readPath(value, ["user"])),
});

const toPullRequestLink = (value: unknown): PullRequestLink => ({
  number: readNumber(value, ["number"], RESPONSE),
  url: readString(value, ["html_url"], RESPONSE),
});

export function createRestGitHubClient({ repository, token }: RestOptions): GitHubClient {
  const repositoryPath = `/repos/${repository.owner}/${repository.name}`;

  async function request(method: string, path: string, body?: unknown): Promise<unknown> {
    const response = await fetch(`${repository.apiUrl}${path}`, {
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

  const inRepository = (path: string): string => `${repositoryPath}${path}`;

  async function listIssueComments(issueNumber: number): Promise<IssueComment[]> {
    const comments: IssueComment[] = [];
    for (let page = 1; ; page += 1) {
      const response = await request(
        "GET",
        inRepository(`/issues/${issueNumber}/comments?per_page=${PAGE_SIZE}&page=${page}`),
      );
      const pageComments = toArray(response).map(toIssueComment);
      comments.push(...pageComments);
      if (pageComments.length < PAGE_SIZE) {
        return comments;
      }
    }
  }

  async function findOrUndefined<Found>(
    read: () => Promise<Found>,
    missingStatuses: readonly number[] = NOT_FOUND_STATUSES,
  ): Promise<Found | undefined> {
    try {
      return await read();
    } catch (error) {
      if (error instanceof GitHubRequestError && missingStatuses.includes(error.status)) {
        return undefined;
      }
      throw error;
    }
  }

  return {
    async findAuthenticatedLogin() {
      return findOrUndefined(async () => {
        const response = await request("GET", "/user");
        return readString(response, ["login"], RESPONSE);
      }, PERMISSION_DENIED_STATUSES);
    },
    listIssueComments,
    async createIssueComment(issueNumber, body) {
      await request("POST", inRepository(`/issues/${issueNumber}/comments`), { body });
    },
    async updateIssueComment(commentId, body) {
      await request("PATCH", inRepository(`/issues/comments/${commentId}`), { body });
    },
    async findBranchSha(branch) {
      return findOrUndefined(async () => {
        const response = await request("GET", inRepository(`/git/ref/heads/${encodePath(branch)}`));
        return readString(response, ["object", "sha"], RESPONSE);
      });
    },
    async isProtectedBranch(branch) {
      const found = await findOrUndefined(() =>
        request("GET", inRepository(`/branches/${encodePath(branch)}`)),
      );
      return readPath(found, ["protected"]) === true;
    },
    async createBranch(branch, sha) {
      await request("POST", inRepository("/git/refs"), { ref: `refs/heads/${branch}`, sha });
    },
    async resetBranch(branch, sha) {
      await request("PATCH", inRepository(`/git/refs/heads/${encodePath(branch)}`), {
        sha,
        force: true,
      });
    },
    async updateFile({ path, branch, content, blobSha, message }) {
      await request("PUT", inRepository(`/contents/${encodePath(path)}`), {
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
      const response = await request("GET", inRepository(`/pulls?${query.toString()}`));
      const [first] = toArray(response);
      return first === undefined ? undefined : toPullRequestLink(first);
    },
    async createPullRequest(pullRequest) {
      const response = await request("POST", inRepository("/pulls"), pullRequest);
      return toPullRequestLink(response);
    },
  };
}
