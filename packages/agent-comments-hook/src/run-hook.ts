import { existsSync } from "node:fs";
import { extname } from "node:path";

import { type CommandOutcome, failedOutcome, silentOutcome } from "./command-outcome.js";
import { formatFeedback, isReported } from "./feedback.js";
import type { Harness } from "./harness.js";
import type { HookOptions } from "./hook-options.js";
import { describeError, parseJson } from "./json.js";
import type { CreateFileLinter } from "./lint/file-linter.js";

export interface HookRun {
  readonly harness: Harness;
  readonly stdin: string;
  readonly options: HookOptions;
  readonly createLinter: CreateFileLinter;
}

export async function runHook({
  harness,
  stdin,
  options,
  createLinter,
}: HookRun): Promise<CommandOutcome> {
  const payload = parseJson(stdin);
  if (!payload.parsed)
    return failedOutcome(`the hook event on stdin is not JSON: ${payload.reason}`);
  const event = harness.adapter.readEvent(payload.value);
  if (event === undefined) return failedOutcome("the hook event on stdin has no cwd.");

  const candidates = event.filePaths.filter(
    (filePath) => options.extensions.includes(extname(filePath)) && existsSync(filePath),
  );
  if (candidates.length === 0) return silentOutcome;

  try {
    const linter = await createLinter(event.cwd);
    const ignored = await Promise.all(candidates.map((filePath) => linter.isIgnored(filePath)));
    const linted = candidates.filter((_, index) => !ignored[index]);
    if (linted.length === 0) return silentOutcome;

    const errors = await linter.lint(linted);
    const reported = errors.filter((error) => isReported(error, options.reportedRules));
    if (reported.length === 0) return silentOutcome;

    return harness.adapter.report(formatFeedback(reported, event.cwd, options.maxMessages));
  } catch (error) {
    return failedOutcome(describeError(error));
  }
}
