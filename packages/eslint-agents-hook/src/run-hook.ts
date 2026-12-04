import { type CommandOutcome, failedOutcome, silentOutcome } from "./command-outcome.js";
import { formatFeedback, isReported } from "./feedback.js";
import type { Harness } from "./harness.js";
import type { HookOptions } from "./hook-options.js";
import { describeError, parseJson } from "./json.js";
import type { CreateFileLinter, LinterOptions } from "./lint/file-linter.js";
import { type Environment, isInside } from "./tool-event.js";

export interface HookRun {
  readonly harness: Harness;
  readonly stdin: string;
  readonly env: Environment;
  readonly options: HookOptions;
  readonly createLinter: CreateFileLinter;
}

const linterOptions = (options: HookOptions): LinterOptions =>
  options.suppressionsLocation === undefined
    ? {}
    : { suppressionsLocation: options.suppressionsLocation };

export async function runHook({
  harness,
  stdin,
  env,
  options,
  createLinter,
}: HookRun): Promise<CommandOutcome> {
  const payload = parseJson(stdin);
  if (!payload.parsed) {
    return failedOutcome(`the hook event on stdin is not JSON: ${payload.reason}`);
  }
  const event = harness.adapter.readEvent(payload.value, env);
  if (event === undefined) return failedOutcome("the hook event on stdin has no cwd.");
  const files = event.filePaths.filter((filePath) => isInside(event.projectDir, filePath));
  if (files.length === 0) return silentOutcome;

  try {
    const created = await createLinter(event.projectDir, linterOptions(options));
    if (!created.created) return failedOutcome(created.reason);

    const errors = await created.linter.lint(files);
    const reported = errors.filter((error) => isReported(error, options.reportedRules));
    if (reported.length === 0) return silentOutcome;

    return harness.adapter.report(formatFeedback(reported, event.projectDir, options.maxMessages));
  } catch (error) {
    return failedOutcome(describeError(error));
  }
}
