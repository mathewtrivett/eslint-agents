import type { GitHubClient, PullRequestLink } from "./github-client.js";
import type { RuleChange } from "./ratchet.js";

export interface PruneRequest {
  branch: string;
  baseBranch: string;
  baseSha: string;
  path: string;
  blobSha: string;
  content: string;
  changes: readonly RuleChange[];
}

export const PRUNE_TITLE = "Prune ESLint suppressions";

export const renderPruneBody = (path: string, changes: readonly RuleChange[]): string =>
  [
    `\`eslint --prune-suppressions\` removed suppressions that no longer occur from \`${path}\`.`,
    "",
    "| Rule | Before | After |",
    "| --- | ---: | ---: |",
    ...changes.map((change) => `| \`${change.rule}\` | ${change.base} | ${change.head} |`),
    "",
  ].join("\n");

async function pointBranchAt(client: GitHubClient, branch: string, sha: string): Promise<void> {
  const current = await client.findBranchSha(branch);
  if (current === undefined) {
    await client.createBranch(branch, sha);
  } else {
    await client.resetBranch(branch, sha);
  }
}

export async function openPrunePullRequest(
  client: GitHubClient,
  request: PruneRequest,
): Promise<PullRequestLink> {
  await pointBranchAt(client, request.branch, request.baseSha);
  await client.updateFile({
    path: request.path,
    branch: request.branch,
    content: request.content,
    blobSha: request.blobSha,
    message: PRUNE_TITLE,
  });
  const existing = await client.findOpenPullRequest(request.branch, request.baseBranch);
  return (
    existing ??
    client.createPullRequest({
      head: request.branch,
      base: request.baseBranch,
      title: PRUNE_TITLE,
      body: renderPruneBody(request.path, request.changes),
    })
  );
}
