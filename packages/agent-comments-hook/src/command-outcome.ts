export interface CommandOutcome {
  readonly exitCode: number;
  readonly stdout: string;
  readonly stderr: string;
}

export const silentOutcome: CommandOutcome = { exitCode: 0, stdout: "", stderr: "" };

export const failedOutcome = (reason: string): CommandOutcome => ({
  exitCode: 1,
  stdout: "",
  stderr: `agent-comments-hook: ${reason}\n`,
});
