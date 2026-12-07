import { join, relative, resolve, sep } from "node:path";

import { isRecord } from "./json.js";
import { isInside, realPath } from "./paths.js";

export type Environment = Readonly<Record<string, string | undefined>>;

export interface EditEvent {
  readonly moment: "edit";
  readonly projectDir: string;
  readonly filePaths: readonly string[];
}

export interface StopEvent {
  readonly moment: "stop";
  readonly projectDir: string;
  readonly continued: boolean;
}

export type HookEvent = EditEvent | StopEvent;

export type Moment = HookEvent["moment"];

export interface ProjectDirSource {
  readonly variable: string;
  readonly worktreesDirectory?: string;
}

export type ReadHookEvent = (payload: unknown, env: Environment) => HookEvent | undefined;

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

const stopEventName = "Stop";

export const readStopOr =
  (readEdit: ReadHookEvent, projectDirSource?: ProjectDirSource): ReadHookEvent =>
  (payload, env) => {
    if (!isRecord(payload) || payload.hook_event_name !== stopEventName) {
      return readEdit(payload, env);
    }
    if (typeof payload.cwd !== "string") return undefined;
    const cwd = payload.cwd;
    return {
      moment: "stop",
      projectDir:
        projectDirSource === undefined ? cwd : projectDirOf(projectDirSource, env, cwd, cwd),
      continued: payload.stop_hook_active === true,
    };
  };

export const readToolInputFilePath =
  (source: ProjectDirSource): ReadHookEvent =>
  (payload, env) => {
    if (!isRecord(payload) || typeof payload.cwd !== "string") return undefined;
    const cwd = payload.cwd;
    const toolInput = payload.tool_input;
    const filePath =
      isRecord(toolInput) && typeof toolInput.file_path === "string"
        ? resolve(cwd, toolInput.file_path)
        : undefined;
    return {
      moment: "edit",
      projectDir: projectDirOf(source, env, cwd, filePath),
      filePaths: filePath === undefined ? [] : [filePath],
    };
  };
