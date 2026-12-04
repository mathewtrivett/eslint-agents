import {
  GitHubRequestError,
  type CommentAuthor,
  type FileUpdate,
  type GitHubClient,
  type IssueComment,
  type PullRequestLink,
  type PullRequestRequest,
} from "../src/github-client.js";

export const ACTIONS_BOT: CommentAuthor = { login: "github-actions[bot]", type: "Bot" };

export interface InMemoryGitHub {
  client: GitHubClient;
  comments: IssueComment[];
  branches: Map<string, string>;
  protectedBranches: Set<string>;
  fileUpdates: FileUpdate[];
  pullRequests: (PullRequestRequest & PullRequestLink)[];
}

export interface InMemoryGitHubOptions {
  writeStatus?: number;
  tokenLogin?: string;
}

export function createInMemoryGitHub(options: InMemoryGitHubOptions = {}): InMemoryGitHub {
  const comments: IssueComment[] = [];
  const branches = new Map<string, string>();
  const protectedBranches = new Set<string>();
  const fileUpdates: FileUpdate[] = [];
  const pullRequests: (PullRequestRequest & PullRequestLink)[] = [];
  const author: CommentAuthor =
    options.tokenLogin === undefined ? ACTIONS_BOT : { login: options.tokenLogin, type: "User" };

  const write = () => {
    if (options.writeStatus !== undefined) {
      throw new GitHubRequestError(options.writeStatus, "Resource not accessible by integration");
    }
  };

  const client: GitHubClient = {
    async findAuthenticatedLogin() {
      return options.tokenLogin;
    },
    async listIssueComments() {
      return comments.map((comment) => ({ ...comment }));
    },
    async createIssueComment(_issueNumber, body) {
      write();
      comments.push({ id: comments.length + 1, body, author });
    },
    async updateIssueComment(commentId, body) {
      write();
      const comment = comments.find((candidate) => candidate.id === commentId);
      if (comment === undefined) {
        throw new GitHubRequestError(404, "Not Found");
      }
      comment.body = body;
    },
    async findBranchSha(branch) {
      return branches.get(branch);
    },
    async isProtectedBranch(branch) {
      return protectedBranches.has(branch);
    },
    async createBranch(branch, sha) {
      write();
      branches.set(branch, sha);
    },
    async resetBranch(branch, sha) {
      write();
      branches.set(branch, sha);
    },
    async updateFile(update) {
      write();
      fileUpdates.push(update);
    },
    async findOpenPullRequest(head, base) {
      return pullRequests.find((pull) => pull.head === head && pull.base === base);
    },
    async createPullRequest(request) {
      write();
      const number = pullRequests.length + 1;
      const pullRequest = { ...request, number, url: `https://example.test/pull/${number}` };
      pullRequests.push(pullRequest);
      return pullRequest;
    },
  };

  return { client, comments, branches, protectedBranches, fileUpdates, pullRequests };
}
