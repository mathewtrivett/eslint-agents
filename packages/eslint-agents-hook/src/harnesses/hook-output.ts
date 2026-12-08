import type { CommandOutcome } from "../command-outcome.js";
import type { Moment } from "../tool-event.js";

export type HookOutput = (feedback: string) => Readonly<Record<string, unknown>>;

export const stopNotice = "Before you finish, fix these ESLint errors in the files you changed:";

export const withStopNotice = (feedback: string): string => `${stopNotice}\n${feedback}`;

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

export type Outputs = Readonly<Record<Moment, HookOutput>>;

export const reportByMoment =
  (outputs: Outputs) =>
  (feedback: string, moment: Moment): CommandOutcome =>
    reportAs(outputs[moment])(feedback);

export const blockAtStop = (feedback: string) => blockReason(withStopNotice(feedback));
