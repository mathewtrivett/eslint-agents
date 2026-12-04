import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative, resolve, sep } from "node:path";
import {
  ESLINT_EXIT_CODES,
  findEslint,
  lintAndPrune,
  unsupportedVersionMessage,
  type InstalledEslint,
} from "./eslint.js";
import {
  EVENT_KINDS,
  isPushToDefaultBranch,
  type ActionEvent,
  type PullRequestEvent,
  type PushEvent,
} from "./event.js";
import { blobSha, ensureCommit, readFileAtCommit, repositoryPath } from "./git.js";
import {
  GitHubRequestError,
  PERMISSION_DENIED_STATUSES,
  type GitHubClient,
} from "./github-client.js";
import { MODES, type Inputs } from "./inputs.js";
import { openPrunePullRequest } from "./prune-pull-request.js";
import {
  compareRules,
  filesWithFewerSuppressions,
  findIncreases,
  sameSuppressions,
} from "./ratchet.js";
import { renderReport, REPORT_MARKER } from "./report.js";
import { upsertStickyComment } from "./sticky-comment.js";
import {
  inScope,
  parseSuppressions,
  SCOPES,
  totalCount,
  type Suppressions,
} from "./suppressions.js";
import { commentCharactersRemoved, estimateTokens } from "./tokens.js";
import { writeSummary, type Logger, type WorkflowFiles } from "./workflow.js";

export interface RunContext {
  cwd: string;
  inputs: Inputs;
  event: ActionEvent;
  github: GitHubClient;
  logger: Logger;
  files: WorkflowFiles;
}

export interface RunOutcome {
  failed: boolean;
  remaining: number;
  tokens: number;
}

interface LintResult {
  exitCode: number;
  committedText: string | undefined;
  prunedText: string;
}

interface Suppressed {
  location: string;
  committedText: string | undefined;
  prunedText: string;
  committed: Suppressions;
  pruned: Suppressions;
}

const EMPTY_SUPPRESSIONS = "{}";

const toCwdPath = (cwd: string, path: string): string =>
  relative(cwd, resolve(cwd, path)).split(sep).join("/");

const readOptional = (path: string): string | undefined =>
  existsSync(path) ? readFileSync(path, "utf8") : undefined;

function lintWithPrunedCopy(
  eslint: InstalledEslint,
  context: RunContext,
  location: string,
): LintResult {
  const committedText = readOptional(join(context.cwd, location));
  const directory = mkdtempSync(join(tmpdir(), "eslint-ratchet-"));
  try {
    const copy = join(directory, "eslint-suppressions.json");
    writeFileSync(copy, committedText ?? EMPTY_SUPPRESSIONS);
    const result = lintAndPrune(eslint, context.cwd, copy);
    const output = `${result.stdout}${result.stderr}`.trimEnd();
    if (output !== "") {
      context.logger.info(output);
    }
    return { exitCode: result.exitCode, committedText, prunedText: readFileSync(copy, "utf8") };
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

function commentTokens(
  context: RunContext,
  baseSha: string,
  base: Suppressions,
  head: Suppressions,
) {
  const files = filesWithFewerSuppressions(
    inScope(base, SCOPES.agentComments),
    inScope(head, SCOPES.agentComments),
  );
  const characters = files.reduce(
    (total, file) =>
      total +
      commentCharactersRemoved({
        base: readFileAtCommit(context.cwd, baseSha, file),
        head: readOptional(join(context.cwd, file)),
      }),
    0,
  );
  return { characters, tokens: estimateTokens(characters) };
}

async function publishReport(context: RunContext, issueNumber: number, markdown: string) {
  if (context.inputs.comment) {
    try {
      const result = await upsertStickyComment(
        context.github,
        issueNumber,
        REPORT_MARKER,
        markdown,
      );
      context.logger.info(`The pull request comment was ${result}.`);
      return;
    } catch (error) {
      const denied =
        error instanceof GitHubRequestError && PERMISSION_DENIED_STATUSES.includes(error.status);
      const message = error instanceof Error ? error.message : String(error);
      context.logger.info(
        denied
          ? "The token cannot write pull request comments, as on pull requests from forks. The report is in the job summary."
          : `Could not write the pull request comment (${message}). The report is in the job summary.`,
      );
    }
  }
  if (!writeSummary(context.files, markdown)) {
    context.logger.info(markdown);
  }
}

async function checkPullRequest(
  context: RunContext,
  event: PullRequestEvent,
  suppressed: Suppressed,
): Promise<{ failed: boolean; tokens: number }> {
  const { scope, mode, suppressionsLocation } = context.inputs;
  ensureCommit(context.cwd, event.baseSha);
  const baseText = readFileAtCommit(context.cwd, event.baseSha, suppressed.location);
  const base = parseSuppressions(baseText ?? EMPTY_SUPPRESSIONS, `${suppressed.location} on base`);
  const increases = findIncreases(inScope(base, scope), inScope(suppressed.committed, scope));
  for (const increase of increases) {
    context.logger.error(
      `${increase.file}: ${increase.rule} suppressions went from ${increase.base} to ${increase.head}. Fix the new violations instead of suppressing them.`,
    );
  }
  const comments = commentTokens(context, event.baseSha, base, suppressed.pruned);
  const markdown = renderReport({
    scope,
    suppressionsLocation,
    mode,
    changes: compareRules(inScope(base, scope), inScope(suppressed.pruned, scope)),
    increases,
    unpruned: unprunedCount(suppressed, context.inputs),
    remaining: totalCount(inScope(suppressed.pruned, scope)),
    commentCharactersRemoved: comments.characters,
    tokens: comments.tokens,
  });
  await publishReport(context, event.number, markdown);
  return { failed: increases.length > 0, tokens: comments.tokens };
}

const unprunedCount = (suppressed: Suppressed, inputs: Inputs): number =>
  totalCount(inScope(suppressed.committed, inputs.scope)) -
  totalCount(inScope(suppressed.pruned, inputs.scope));

function checkUnpruned(context: RunContext, suppressed: Suppressed): boolean {
  const unpruned = unprunedCount(suppressed, context.inputs);
  if (unpruned === 0) {
    return false;
  }
  const message = `Suppressions in ${suppressed.location} that no longer occur: ${unpruned}. Run \`eslint --prune-suppressions\` and commit the file.`;
  if (context.inputs.mode === MODES.fail) {
    context.logger.error(message);
    return true;
  }
  context.logger.warning(message);
  return false;
}

async function autoPrune(
  context: RunContext,
  event: PushEvent,
  suppressed: Suppressed,
): Promise<void> {
  if (
    suppressed.committedText === undefined ||
    sameSuppressions(suppressed.committed, suppressed.pruned)
  ) {
    context.logger.info("No suppressions to prune.");
    return;
  }
  const pullRequest = await openPrunePullRequest(context.github, {
    branch: context.inputs.pruneBranch,
    baseBranch: event.defaultBranch,
    baseSha: event.sha,
    path: repositoryPath(context.cwd, suppressed.location),
    blobSha: blobSha(context.cwd, event.sha, suppressed.location),
    content: suppressed.prunedText,
    changes: compareRules(suppressed.committed, suppressed.pruned),
  });
  context.logger.info(`Opened ${pullRequest.url} to prune suppressions.`);
}

function lintFailure(exitCode: number): string | undefined {
  if (exitCode === ESLINT_EXIT_CODES.violations) {
    return "ESLint found violations that are not suppressed. Fix them.";
  }
  if (exitCode !== ESLINT_EXIT_CODES.clean) {
    return `ESLint exited with code ${exitCode}: it could not lint the project.`;
  }
  return undefined;
}

export async function runRatchet(context: RunContext): Promise<RunOutcome> {
  const eslint = findEslint(context.cwd);
  const versionProblem = unsupportedVersionMessage(eslint.version);
  if (versionProblem !== undefined) {
    context.logger.error(versionProblem);
    return { failed: true, remaining: 0, tokens: 0 };
  }
  const location = toCwdPath(context.cwd, context.inputs.suppressionsLocation);
  const lint = lintWithPrunedCopy(eslint, context, location);
  const lintProblem = lintFailure(lint.exitCode);
  if (lintProblem !== undefined) {
    context.logger.error(lintProblem);
  }
  if (lint.exitCode !== ESLINT_EXIT_CODES.clean && lint.exitCode !== ESLINT_EXIT_CODES.violations) {
    return { failed: true, remaining: 0, tokens: 0 };
  }
  const suppressed: Suppressed = {
    location,
    committedText: lint.committedText,
    prunedText: lint.prunedText,
    committed: parseSuppressions(lint.committedText ?? EMPTY_SUPPRESSIONS, location),
    pruned: parseSuppressions(lint.prunedText, `${location} after pruning`),
  };
  const remaining = totalCount(inScope(suppressed.pruned, context.inputs.scope));
  const { event } = context;
  const pruneOnPush = context.inputs.autoPrune && isPushToDefaultBranch(event);
  const unprunedFailed = pruneOnPush ? false : checkUnpruned(context, suppressed);
  if (pruneOnPush) {
    await autoPrune(context, event, suppressed);
  }
  const pullRequest =
    event.kind === EVENT_KINDS.pullRequest
      ? await checkPullRequest(context, event, suppressed)
      : { failed: false, tokens: 0 };
  return {
    failed: lintProblem !== undefined || unprunedFailed || pullRequest.failed,
    remaining,
    tokens: pullRequest.tokens,
  };
}
