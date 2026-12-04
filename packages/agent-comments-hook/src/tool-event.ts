import { resolve } from "node:path";

import { isRecord } from "./json.js";

export interface ToolEvent {
  readonly cwd: string;
  readonly filePaths: readonly string[];
}

export function readToolInputFilePath(payload: unknown): ToolEvent | undefined {
  if (!isRecord(payload) || typeof payload.cwd !== "string") return undefined;
  const cwd = payload.cwd;
  const toolInput = payload.tool_input;
  const filePath = isRecord(toolInput) ? toolInput.file_path : undefined;
  return { cwd, filePaths: typeof filePath === "string" ? [resolve(cwd, filePath)] : [] };
}
