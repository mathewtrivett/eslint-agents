import type { CommandOutcome } from "../command-outcome.js";

export type HookOutput = (feedback: string) => Readonly<Record<string, unknown>>;

export const blockReason: HookOutput = (feedback) => ({ decision: "block", reason: feedback });

export const additionalContext =
  (hookEventName: string): HookOutput =>
  (feedback) => ({ hookSpecificOutput: { hookEventName, additionalContext: feedback } });

export const reportAs =
  (output: HookOutput) =>
  (feedback: string): CommandOutcome => ({
    exitCode: 0,
    stdout: JSON.stringify(output(feedback)),
    stderr: "",
  });
