import { appendFileSync } from "node:fs";
import { EOL } from "node:os";

export interface Logger {
  info(message: string): void;
  warning(message: string): void;
  error(message: string): void;
}

export interface WorkflowFiles {
  outputPath: string | undefined;
  summaryPath: string | undefined;
}

const escapeAnnotation = (message: string): string =>
  message.replaceAll("%", "%25").replaceAll("\r", "%0D").replaceAll("\n", "%0A");

export const createWorkflowLogger = (write: (line: string) => void): Logger => ({
  info: (message) => write(message),
  warning: (message) => write(`::warning::${escapeAnnotation(message)}`),
  error: (message) => write(`::error::${escapeAnnotation(message)}`),
});

export function writeOutputs(
  files: WorkflowFiles,
  outputs: Readonly<Record<string, number | string>>,
) {
  if (files.outputPath === undefined) {
    return;
  }
  const lines = Object.entries(outputs).map(([name, value]) => `${name}=${value}${EOL}`);
  appendFileSync(files.outputPath, lines.join(""));
}

export function writeSummary(files: WorkflowFiles, markdown: string): boolean {
  if (files.summaryPath === undefined) {
    return false;
  }
  appendFileSync(files.summaryPath, `${markdown}${EOL}`);
  return true;
}
