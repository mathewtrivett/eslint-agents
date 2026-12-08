import { posix } from "node:path";

import type { Harness } from "../harness.js";
import { readStopOr, readToolInputFilePath } from "../tool-event.js";
import { blockAtStop, blockReason, reportByMoment } from "./hook-output.js";

const name = "claude";
const projectDirVariable = "CLAUDE_PROJECT_DIR";
const projectDirSource = {
  variable: projectDirVariable,
  worktreesDirectory: posix.join(".claude", "worktrees"),
};

export const claudeCode: Harness = {
  name,
  adapter: {
    readEvent: readStopOr(readToolInputFilePath(projectDirSource), projectDirSource),
    report: reportByMoment({ edit: blockReason, stop: blockAtStop }),
  },
  installation: {
    settingsPath: posix.join(".claude", "settings.json"),
    events: [{ event: "PostToolUse", matcher: "Edit|Write" }, { event: "Stop" }],
    handler: (binPath, hookArguments) => ({
      type: "command",
      command: "node",
      args: [`\${${projectDirVariable}}/${binPath}`, "--harness", name, ...hookArguments],
    }),
  },
};
