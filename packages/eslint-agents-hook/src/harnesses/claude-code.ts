import { posix } from "node:path";

import type { Harness } from "../harness.js";
import { readToolInputFilePath } from "../tool-event.js";
import { blockReason, reportAs } from "./hook-output.js";

const name = "claude";
const projectDirVariable = "CLAUDE_PROJECT_DIR";

export const claudeCode: Harness = {
  name,
  adapter: {
    readEvent: readToolInputFilePath({
      variable: projectDirVariable,
      worktreesDirectory: posix.join(".claude", "worktrees"),
    }),
    report: reportAs(blockReason),
  },
  installation: {
    settingsPath: posix.join(".claude", "settings.json"),
    event: "PostToolUse",
    matcher: "Edit|Write",
    handler: (binPath, hookArguments) => ({
      type: "command",
      command: "node",
      args: [`\${${projectDirVariable}}/${binPath}`, "--harness", name, ...hookArguments],
    }),
  },
};
