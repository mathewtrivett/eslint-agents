import type { GitHubClient, PullRequestLink } from "./github-client.js";
import type { SuppressionDiff } from "./suppression-changes.js";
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

export const pruneBranchProblem = (branch: string, defaultBranch: string): string | undefined =>
  branch === defaultBranch
    ? `prune-branch is the default branch, ${defaultBranch}. Auto-prune resets its branch, so it needs a branch of its own.`
    : undefined;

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
  const body = renderPruneBody(request.path, request.diff);
  const existing = await client.findOpenPullRequest(request.branch, request.baseBranch);
  if (existing !== undefined) {
    await client.updatePullRequestBody(existing.number, body);
    return existing;
  }
  return client.createPullRequest({
    head: request.branch,
    base: request.baseBranch,
    title: PRUNE_TITLE,
    body,
  });
}

export async function closeStalePrunePullRequest(
  client: GitHubClient,
  branch: string,
  baseBranch: string,
): Promise<PullRequestLink | undefined> {
  const stale = await client.findOpenPullRequest(branch, baseBranch);
  if (stale !== undefined) {
    await client.closePullRequest(stale.number);
  }
  return stale;
}
