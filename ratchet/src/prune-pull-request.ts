import type { GitHubClient, PullRequestLink } from "./github-client.js";
import type { SuppressionDiff } from "./ratchet.js";
import { renderDiffTable } from "./report.js";

export interface PruneRequest {
  branch: string;
  baseBranch: string;
  baseSha: string;
  path: string;
  blobSha: string;
  content: string;
  diff: SuppressionDiff;
}

export const PRUNE_TITLE = "Prune ESLint suppressions";

export const renderPruneBody = (path: string, diff: SuppressionDiff): string =>
  [
    `\`eslint --prune-suppressions\` removed suppressions that no longer occur from \`${path}\`.`,
    "",
    ...renderDiffTable(diff),
    "",
  ].join("\n");

export async function pruneBranchProblem(
  client: GitHubClient,
  branch: string,
  defaultBranch: string,
): Promise<string | undefined> {
  if (branch === defaultBranch) {
    return `prune-branch is the default branch, ${defaultBranch}. Auto-prune resets its branch, so it needs a branch of its own.`;
  }
  const isProtected = await client.isProtectedBranch(branch);
  return isProtected
    ? `prune-branch ${branch} is protected. Auto-prune resets its branch, so it needs an unprotected branch of its own.`
    : undefined;
}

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
      body: renderPruneBody(request.path, request.diff),
    })
  );
}
