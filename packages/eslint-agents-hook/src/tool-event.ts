import { join, relative, resolve, sep } from "node:path";

import { isRecord } from "./json.js";
import { isInside, realPath } from "./paths.js";

export type Environment = Readonly<Record<string, string | undefined>>;

export interface ToolEvent {
  readonly projectDir: string;
  readonly filePaths: readonly string[];
}

export interface ProjectDirSource {
  readonly variable: string;
  readonly worktreesDirectory?: string;
}

export type ReadToolEvent = (payload: unknown, env: Environment) => ToolEvent | undefined;

function worktreeRoot(worktrees: string, filePath: string): string | undefined {
  if (!isInside(worktrees, filePath)) return undefined;
  const [name = "", ...rest] = relative(realPath(worktrees), realPath(filePath)).split(sep);
  return name === "" || rest.length === 0 ? undefined : join(worktrees, name);
}

function projectDirOf(
  source: ProjectDirSource,
  env: Environment,
  cwd: string,
  filePath: string | undefined,
): string {
  const declared = env[source.variable];
  if (declared === undefined || declared === "" || filePath === undefined) return cwd;
  const worktree =
    source.worktreesDirectory === undefined
      ? undefined
      : worktreeRoot(join(declared, source.worktreesDirectory), filePath);
  if (worktree !== undefined) return worktree;
  return isInside(declared, filePath) ? declared : cwd;
}

export const readToolInputFilePath =
  (source: ProjectDirSource): ReadToolEvent =>
  (payload, env) => {
    if (!isRecord(payload) || typeof payload.cwd !== "string") return undefined;
    const cwd = payload.cwd;
    const toolInput = payload.tool_input;
    const filePath =
      isRecord(toolInput) && typeof toolInput.file_path === "string"
        ? resolve(cwd, toolInput.file_path)
        : undefined;
    return {
      projectDir: projectDirOf(source, env, cwd, filePath),
      filePaths: filePath === undefined ? [] : [filePath],
    };
  };
