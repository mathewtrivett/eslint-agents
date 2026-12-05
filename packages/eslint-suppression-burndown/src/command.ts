import { spawnSync } from "node:child_process";

export interface CommandResult {
  exitCode: number;
  stdout: string;
  stderr: string;
}

const OUTPUT_LIMIT_BYTES = 256 * 1024 * 1024;

export function runCommand(command: string, args: readonly string[], cwd: string): CommandResult {
  const result = spawnSync(command, args, {
    cwd,
    encoding: "utf8",
    maxBuffer: OUTPUT_LIMIT_BYTES,
  });
  if (result.error) {
    throw new Error(`Could not run ${command}: ${result.error.message}`);
  }
  return { exitCode: result.status ?? 1, stdout: result.stdout, stderr: result.stderr };
}
