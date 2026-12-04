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
  fileUpdates: FileUpdate[];
  pullRequests: InMemoryPullRequest[];
}

export interface InMemoryPullRequest extends PullRequestRequest, PullRequestLink {
  state: "open" | "closed";
}

export interface InMemoryGitHubOptions {
  writeStatus?: number;
}

export function createInMemoryGitHub(options: InMemoryGitHubOptions = {}): InMemoryGitHub {
  const comments: IssueComment[] = [];
  const branches = new Map<string, string>();
  const fileUpdates: FileUpdate[] = [];
  const pullRequests: InMemoryPullRequest[] = [];

  const write = () => {
    if (options.writeStatus !== undefined) {
      throw new GitHubRequestError(options.writeStatus, "Resource not accessible by integration");
    }
  };

  const client: GitHubClient = {
    async listIssueComments() {
      return comments.map((comment) => ({ ...comment }));
    },
    async createIssueComment(_issueNumber, body) {
      write();
      comments.push({ id: comments.length + 1, body, author: ACTIONS_BOT });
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
      return pullRequests.find(
        (pull) => pull.head === head && pull.base === base && pull.state === "open",
      );
    },
    async createPullRequest(request) {
      write();
      const number = pullRequests.length + 1;
      const pullRequest: InMemoryPullRequest = {
        ...request,
        number,
        url: `https://example.test/pull/${number}`,
        state: "open",
      };
      pullRequests.push(pullRequest);
      return { number, url: pullRequest.url };
    },
    async updatePullRequestBody(pullNumber, body) {
      write();
      const pullRequest = pullRequests.find((candidate) => candidate.number === pullNumber);
      if (pullRequest !== undefined) {
        pullRequest.body = body;
      }
    },
    async closePullRequest(pullNumber) {
      write();
      const pullRequest = pullRequests.find((candidate) => candidate.number === pullNumber);
      if (pullRequest !== undefined) {
        pullRequest.state = "closed";
      }
    },
  };

  return { client, comments, branches, fileUpdates, pullRequests };
}
