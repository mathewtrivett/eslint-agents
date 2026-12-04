import { posix } from "node:path";

import type { Harness } from "../harness.js";
import { readToolInputFilePath } from "../tool-event.js";
import { blockReason, reportAs } from "./hook-output.js";

const hookEventName = "PostToolUse";
const projectDirVariable = "CLAUDE_PROJECT_DIR";

export const claudeCode: Harness = {
  name: "claude",
  adapter: {
    readEvent: readToolInputFilePath(projectDirVariable),
    report: reportAs(blockReason),
  },
  installation: {
    settingsPath: posix.join(".claude", "settings.json"),
    event: hookEventName,
    matcher: "Edit|Write",
    handler: (binPath) => ({
      type: "command",
      command: "node",
      args: [`\${${projectDirVariable}}/${binPath}`, "--harness", "claude"],
    }),
  },
};
