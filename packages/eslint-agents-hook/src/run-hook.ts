import { changedFiles } from "./changed-files.js";
import { type CommandOutcome, failedOutcome, silentOutcome } from "./command-outcome.js";
import { describeError } from "./errors.js";
import { formatFeedback, isReported } from "./feedback.js";
import type { Harness } from "./harness.js";
import type { HookOptions } from "./hook-options.js";
import { parseJson } from "./json.js";
import type { CreateFileLinter } from "./lint/file-linter.js";
import { isInside, realPath } from "./paths.js";
import type { Environment, HookEvent } from "./tool-event.js";

export interface HookRun {
  readonly harness: Harness;
  readonly stdin: string;
  readonly env: Environment;
  readonly options: HookOptions;
  readonly createLinter: CreateFileLinter;
}

async function filesToLint(event: HookEvent, projectDir: string): Promise<readonly string[]> {
  if (event.moment === "stop") {
    if (event.continued) return [];
    const changed = await changedFiles(projectDir);
    return changed.map(realPath);
  }
  return event.filePaths.filter((filePath) => isInside(projectDir, filePath)).map(realPath);
}

export async function runHook({
  harness,
  stdin,
  env,
  options,
  createLinter,
}: HookRun): Promise<CommandOutcome> {
  const payload = parseJson(stdin);
  if (!payload.ok) return failedOutcome(`the hook event on stdin is not JSON: ${payload.reason}`);

  try {
    const event = harness.adapter.readEvent(payload.value, env);
    if (event === undefined) return failedOutcome("the hook event on stdin has no cwd.");
    const projectDir = realPath(event.projectDir);
    const files = await filesToLint(event, projectDir);
    if (files.length === 0) return silentOutcome;

    const created = await createLinter(projectDir, options.lint);
    if (!created.ok) return failedOutcome(created.reason);

    const errors = await created.value.lint(files);
    const reported = errors.filter((error) => isReported(error, options.reportedRules));
    if (reported.length === 0) return silentOutcome;

    return harness.adapter.report(
      formatFeedback(reported, projectDir, options.maxMessages),
      event.moment,
    );
  } catch (error) {
    return failedOutcome(describeError(error));
  }
}
