import { posix } from "node:path";

import type { Harness } from "../harness.js";
import { installedBinPath } from "../installed-bin.js";
import { readToolInputFilePath } from "../tool-event.js";

export const claudeCode: Harness = {
  name: "claude",
  adapter: {
    readEvent: readToolInputFilePath,
    report: (feedback) => ({ exitCode: 2, stdout: "", stderr: `${feedback}\n` }),
  },
  installation: {
    settingsPath: posix.join(".claude", "settings.json"),
    event: "PostToolUse",
    matcher: "Edit|Write",
    handler: {
      type: "command",
      command: "node",
      args: [posix.join("${CLAUDE_PROJECT_DIR}", installedBinPath), "--harness", "claude"],
    },
  },
};
