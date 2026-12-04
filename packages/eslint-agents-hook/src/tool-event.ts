import { isAbsolute, relative, resolve } from "node:path";

import { isRecord } from "./json.js";

export type Environment = Readonly<Record<string, string | undefined>>;

export interface ToolEvent {
  readonly projectDir: string;
  readonly filePaths: readonly string[];
}

export const isInside = (directory: string, path: string): boolean => {
  const fromDirectory = relative(directory, path);
  return !fromDirectory.startsWith("..") && !isAbsolute(fromDirectory);
};

export type ReadToolEvent = (payload: unknown, env: Environment) => ToolEvent | undefined;

export const readToolInputFilePath =
  (projectDirVariable: string): ReadToolEvent =>
  (payload, env) => {
    if (!isRecord(payload) || typeof payload.cwd !== "string") return undefined;
    const cwd = payload.cwd;
    const projectDir = env[projectDirVariable] || cwd;
    const toolInput = payload.tool_input;
    const filePath = isRecord(toolInput) ? toolInput.file_path : undefined;
    return { projectDir, filePaths: typeof filePath === "string" ? [resolve(cwd, filePath)] : [] };
  };
