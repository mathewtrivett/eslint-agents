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

function worktreeRoot(worktrees: string, cwd: string): string | undefined {
  if (!isInside(worktrees, cwd)) return undefined;
  const [name = ""] = relative(realPath(worktrees), realPath(cwd)).split(sep);
  return name === "" ? undefined : join(worktrees, name);
}

function projectDirOf(source: ProjectDirSource, env: Environment, cwd: string): string {
  const declared = env[source.variable];
  if (declared === undefined || declared === "" || !isInside(declared, cwd)) return cwd;
  if (source.worktreesDirectory === undefined) return declared;
  return worktreeRoot(join(declared, source.worktreesDirectory), cwd) ?? declared;
}

export const readToolInputFilePath =
  (source: ProjectDirSource): ReadToolEvent =>
  (payload, env) => {
    if (!isRecord(payload) || typeof payload.cwd !== "string") return undefined;
    const cwd = payload.cwd;
    const toolInput = payload.tool_input;
    const filePath = isRecord(toolInput) ? toolInput.file_path : undefined;
    return {
      projectDir: projectDirOf(source, env, cwd),
      filePaths: typeof filePath === "string" ? [resolve(cwd, filePath)] : [],
    };
  };
