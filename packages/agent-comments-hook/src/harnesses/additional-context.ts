import type { CommandOutcome } from "../command-outcome.js";

export const reportAsAdditionalContext =
  (hookEventName: string) =>
  (feedback: string): CommandOutcome => ({
    exitCode: 0,
    stdout: JSON.stringify({ hookSpecificOutput: { hookEventName, additionalContext: feedback } }),
    stderr: "",
  });
