import { posix } from "node:path";

import type { Harness } from "../harness.js";
import { installedBinPath } from "../installed-bin.js";
import { readToolInputFilePath } from "../tool-event.js";

const hookEventName = "AfterTool";

export const geminiCli: Harness = {
  name: "gemini",
  adapter: {
    readEvent: readToolInputFilePath,
    report: (feedback) => ({
      exitCode: 0,
      stdout: JSON.stringify({
        hookSpecificOutput: { hookEventName, additionalContext: feedback },
      }),
      stderr: "",
    }),
  },
  installation: {
    settingsPath: posix.join(".gemini", "settings.json"),
    event: hookEventName,
    matcher: "write_file|replace",
    handler: {
      name: "agent-comments-hook",
      type: "command",
      command: `node "${posix.join("$GEMINI_PROJECT_DIR", installedBinPath)}" --harness gemini`,
    },
  },
};
