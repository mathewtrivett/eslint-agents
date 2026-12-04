import type { GitHubClient, IssueComment } from "./github-client.js";

export const STICKY_COMMENT_RESULTS = { created: "created", updated: "updated" } as const;

export type StickyCommentResult =
  (typeof STICKY_COMMENT_RESULTS)[keyof typeof STICKY_COMMENT_RESULTS];

export const BOT_AUTHOR_TYPE = "Bot";

export const isOwnComment = (comment: IssueComment, marker: string): boolean =>
  comment.body.includes(marker) && comment.author?.type === BOT_AUTHOR_TYPE;

export async function upsertStickyComment(
  client: GitHubClient,
  issueNumber: number,
  marker: string,
  body: string,
): Promise<StickyCommentResult> {
  const comments = await client.listIssueComments(issueNumber);
  const existing = comments.find((comment) => isOwnComment(comment, marker));
  if (existing === undefined) {
    await client.createIssueComment(issueNumber, body);
    return STICKY_COMMENT_RESULTS.created;
  }
  await client.updateIssueComment(existing.id, body);
  return STICKY_COMMENT_RESULTS.updated;
}
