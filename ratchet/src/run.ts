import { posix } from "node:path";
import {
  EVENT_KINDS,
  isPushToDefaultBranch,
  type ActionEvent,
  type PullRequestEvent,
  type PushEvent,
} from "./event.js";
import {
  GitHubRequestError,
  PERMISSION_DENIED_STATUSES,
  type GitHubClient,
} from "./github-client.js";
import { MODES, type Inputs } from "./inputs.js";
import { unsupportedVersionMessage } from "./installed-eslint.js";
import { openPrunePullRequest, pruneBranchProblem } from "./prune-pull-request.js";
import {
  diffByRule,
  findIncreases,
  followRenames,
  sameSuppressions,
  type SuppressionDiff,
} from "./ratchet.js";
import { renderReport, REPORT_MARKER } from "./report.js";
import type { SourceHistory } from "./source-history.js";
import { upsertStickyComment } from "./sticky-comment.js";
import { ESLINT_EXIT_CODES, type SuppressionLinter } from "./suppression-linter.js";
import { parseSuppressions, selectRules, totalCount, type Suppressions } from "./suppressions.js";
import { writeSummary, type Logger, type WorkflowFiles } from "./workflow.js";
import type { WorkingTree } from "./working-tree.js";

export interface RunContext {
  inputs: Inputs;
  event: ActionEvent;
  github: GitHubClient;
  history: SourceHistory;
  workingTree: WorkingTree;
  suppressionLinter: SuppressionLinter;
  logger: Logger;
  files: WorkflowFiles;
}

export interface RunOutcome {
  failed: boolean;
  remaining: number;
  diff: SuppressionDiff;
}

interface Suppressed {
  location: string;
  committedText: string | undefined;
  prunedText: string;
  committed: Suppressions;
  pruned: Suppressions;
}

const EMPTY_SUPPRESSIONS = "{}";

const EMPTY_DIFF: SuppressionDiff = { rules: [], total: { before: 0, after: 0, change: 0 } };

const FAILED: RunOutcome = { failed: true, remaining: 0, diff: EMPTY_DIFF };

export const normalizeLocation = (location: string): string =>
  posix.normalize(location.replaceAll("\\", "/")).replace(/^\.\//, "");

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

const unprunedCount = (suppressed: Suppressed, inputs: Inputs): number =>
  totalCount(selectRules(suppressed.committed, inputs.rules)) -
  totalCount(selectRules(suppressed.pruned, inputs.rules));

function readMergeBase(context: RunContext, event: PullRequestEvent, location: string) {
  const mergeBase = context.history.mergeBase(event.baseSha);
  const text = context.history.readFile(mergeBase, location);
  return followRenames(
    parseSuppressions(text ?? EMPTY_SUPPRESSIONS, `${location} at ${mergeBase}`),
    context.history.renames(mergeBase),
  );
}

async function checkPullRequest(
  context: RunContext,
  event: PullRequestEvent,
  suppressed: Suppressed,
): Promise<{ failed: boolean; diff: SuppressionDiff }> {
  const { inputs } = context;
  const base = selectRules(readMergeBase(context, event, suppressed.location), inputs.rules);
  const increases = findIncreases(base, selectRules(suppressed.committed, inputs.rules));
  for (const increase of increases) {
    context.logger.error(
      `${increase.file}: ${increase.rule} suppressions went from ${increase.base} to ${increase.head}. Fix the new violations instead of suppressing them.`,
    );
  }
  const diff = diffByRule(base, selectRules(suppressed.pruned, inputs.rules));
  const markdown = renderReport({
    rules: inputs.rules,
    suppressionsLocation: suppressed.location,
    mode: inputs.mode,
    diff,
    increases,
    unpruned: unprunedCount(suppressed, inputs),
  });
  await publishReport(context, event.number, markdown);
  return { failed: increases.length > 0, diff };
}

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
): Promise<boolean> {
  const branch = context.inputs.pruneBranch;
  const problem = await pruneBranchProblem(context.github, branch, event.defaultBranch);
  if (problem !== undefined) {
    context.logger.error(problem);
    return true;
  }
  if (
    suppressed.committedText === undefined ||
    sameSuppressions(suppressed.committed, suppressed.pruned)
  ) {
    context.logger.info("No suppressions to prune.");
    return false;
  }
  const pullRequest = await openPrunePullRequest(context.github, {
    branch,
    baseBranch: event.defaultBranch,
    baseSha: event.sha,
    path: context.history.repositoryPath(suppressed.location),
    blobSha: context.history.blobSha(event.sha, suppressed.location),
    content: suppressed.prunedText,
    diff: diffByRule(suppressed.committed, suppressed.pruned),
  });
  context.logger.info(`Opened ${pullRequest.url} to prune suppressions.`);
  return false;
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
  const versionProblem = unsupportedVersionMessage(context.suppressionLinter.version);
  if (versionProblem !== undefined) {
    context.logger.error(versionProblem);
    return FAILED;
  }
  const location = normalizeLocation(context.inputs.suppressionsLocation);
  const committedText = context.workingTree.read(location);
  const lint = context.suppressionLinter.lintAndPrune(committedText ?? EMPTY_SUPPRESSIONS);
  if (lint.output !== "") {
    context.logger.info(lint.output);
  }
  const lintProblem = lintFailure(lint.exitCode);
  if (lintProblem !== undefined) {
    context.logger.error(lintProblem);
  }
  if (lint.exitCode !== ESLINT_EXIT_CODES.clean && lint.exitCode !== ESLINT_EXIT_CODES.violations) {
    return FAILED;
  }
  const suppressed: Suppressed = {
    location,
    committedText,
    prunedText: lint.prunedText,
    committed: parseSuppressions(committedText ?? EMPTY_SUPPRESSIONS, location),
    pruned: parseSuppressions(lint.prunedText, `${location} after pruning`),
  };
  const { event, inputs } = context;
  const pruneOnPush = inputs.autoPrune && isPushToDefaultBranch(event);
  const unprunedFailed = pruneOnPush ? false : checkUnpruned(context, suppressed);
  const pruneFailed = pruneOnPush ? await autoPrune(context, event, suppressed) : false;
  const pullRequest =
    event.kind === EVENT_KINDS.pullRequest
      ? await checkPullRequest(context, event, suppressed)
      : {
          failed: false,
          diff: diffByRule(
            selectRules(suppressed.committed, inputs.rules),
            selectRules(suppressed.pruned, inputs.rules),
          ),
        };
  return {
    failed: lintProblem !== undefined || unprunedFailed || pruneFailed || pullRequest.failed,
    remaining: totalCount(selectRules(suppressed.pruned, inputs.rules)),
    diff: pullRequest.diff,
  };
}
