import { existsSync } from "node:fs";
import { dirname, join, posix, resolve } from "node:path";

import type { Harness } from "../harness.js";
import { isRecord } from "../json.js";
import { type ReadHookEvent, readStopOr } from "../tool-event.js";
import { patchedFilePaths } from "./apply-patch.js";
import { blockAtStop, reportByMoment } from "./hook-output.js";

const name = "codex";
const gitRootCommand = "$(git rev-parse --show-toplevel)";
const appliedNotice = "The patch was applied. ESLint reports these errors in the files it changed:";

function gitRoot(directory: string): string | undefined {
  if (existsSync(join(directory, ".git"))) return directory;
  const parent = dirname(directory);
  return parent === directory ? undefined : gitRoot(parent);
}

const readApplyPatch: ReadHookEvent = (payload) => {
  if (!isRecord(payload) || typeof payload.cwd !== "string") return undefined;
  const cwd = payload.cwd;
  const toolInput = payload.tool_input;
  const patch =
    isRecord(toolInput) && typeof toolInput.command === "string" ? toolInput.command : "";
  return {
    moment: "edit",
    projectDir: cwd,
    filePaths: patchedFilePaths(patch).map((path) => resolve(cwd, path)),
  };
};

export const codex: Harness = {
  name,
  adapter: {
    readEvent: readStopOr(readApplyPatch),
    report: reportByMoment({
      edit: (feedback) => ({ decision: "block", reason: `${appliedNotice}\n${feedback}` }),
      stop: blockAtStop,
    }),
  },
  installation: {
    settingsPath: posix.join(".codex", "hooks.json"),
    events: [{ event: "PostToolUse", matcher: "apply_patch" }, { event: "Stop" }],
    commandRoot: (projectDir) => gitRoot(projectDir) ?? projectDir,
    handler: (binPath, hookArguments) => ({
      type: "command",
      command: [`node "${gitRootCommand}/${binPath}"`, "--harness", name, ...hookArguments].join(
        " ",
      ),
    }),
  },
};
