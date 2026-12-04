import type { GitHubClient, IssueComment } from "./github-client.js";

export const STICKY_COMMENT_RESULTS = { created: "created", updated: "updated" } as const;

export type StickyCommentResult =
  (typeof STICKY_COMMENT_RESULTS)[keyof typeof STICKY_COMMENT_RESULTS];

export const BOT_AUTHOR_TYPE = "Bot";

export const isOwnComment = (
  comment: IssueComment,
  marker: string,
  tokenLogin: string | undefined,
): boolean =>
  comment.body.includes(marker) &&
  (tokenLogin === undefined
    ? comment.author?.type === BOT_AUTHOR_TYPE
    : comment.author?.login === tokenLogin);

export async function upsertStickyComment(
  client: GitHubClient,
  issueNumber: number,
  marker: string,
  body: string,
): Promise<StickyCommentResult> {
  const tokenLogin = await client.findAuthenticatedLogin();
  const comments = await client.listIssueComments(issueNumber);
  const existing = comments.find((comment) => isOwnComment(comment, marker, tokenLogin));
  if (existing === undefined) {
    await client.createIssueComment(issueNumber, body);
    return STICKY_COMMENT_RESULTS.created;
  }
  await client.updateIssueComment(existing.id, body);
  return STICKY_COMMENT_RESULTS.updated;
}
