import { main } from "../src/cli.js";
import { createEslintFileLinter } from "../src/lint/eslint-file-linter.js";
import type { CreateFileLinter } from "../src/lint/file-linter.js";
import type { Environment } from "../src/tool-event.js";

export const varShipping = [
  "var rate = 4;",
  "export const price = (kilos) => kilos * rate;",
  "",
].join("\n");

export const cleanShipping = [
  "const rate = 4;",
  "export const price = (kilos) => kilos * rate;",
  "",
].join("\n");

export const commentedShipping = [
  "export function price(kilos) {",
  "  // four per kilo",
  "  return kilos * 4;",
  "}",
  "",
].join("\n");

export const claudeEvent = "claude-code-post-tool-use.json";
export const geminiEvent = "gemini-cli-after-tool.json";

export const varError = "src/shipping.js:1 no-var Unexpected var, use let or const instead.";

export const silent = { exitCode: 0, stdout: "", stderr: "" };

export const blockReason = (feedback: string) => ({
  exitCode: 0,
  stdout: JSON.stringify({ decision: "block", reason: feedback }),
  stderr: "",
});

export const additionalContext = (hookEventName: string, feedback: string) => ({
  exitCode: 0,
  stdout: JSON.stringify({ hookSpecificOutput: { hookEventName, additionalContext: feedback } }),
  stderr: "",
});

export async function runCommand(
  argv: readonly string[],
  stdin: string,
  env: Environment = {},
  createLinter: CreateFileLinter = createEslintFileLinter,
) {
  const outcome = await main(argv, {
    cwd: process.cwd(),
    env,
    readStdin: () => Promise.resolve(stdin),
    createLinter,
  });
  return outcome;
}
