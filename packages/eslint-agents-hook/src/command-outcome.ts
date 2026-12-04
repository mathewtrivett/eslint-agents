import { packageName } from "./package-name.js";

export interface CommandOutcome {
  readonly exitCode: number;
  readonly stdout: string;
  readonly stderr: string;
}

export const silentOutcome: CommandOutcome = { exitCode: 0, stdout: "", stderr: "" };

export const failedOutcome = (reason: string): CommandOutcome => ({
  exitCode: 1,
  stdout: "",
  stderr: `${packageName}: ${reason}\n`,
});
