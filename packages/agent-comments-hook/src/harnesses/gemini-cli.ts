import { posix } from "node:path";

import type { Harness } from "../harness.js";
import { isRecord } from "../json.js";
import { packageName } from "../package-name.js";
import { readToolInputFilePath } from "../tool-event.js";
import { reportAsAdditionalContext } from "./additional-context.js";

const hookEventName = "AfterTool";
const projectDirVariable = "GEMINI_PROJECT_DIR";

export const geminiCli: Harness = {
  name: "gemini",
  adapter: {
    readEvent: readToolInputFilePath(projectDirVariable),
    report: reportAsAdditionalContext(hookEventName),
  },
  installation: {
    settingsPath: posix.join(".gemini", "settings.json"),
    event: hookEventName,
    matcher: "write_file|replace",
    handler: (binPath) => ({
      name: packageName,
      type: "command",
      command: `node "$${projectDirVariable}/${binPath}" --harness gemini`,
    }),
    isHandler: (entry) => isRecord(entry) && entry.name === packageName,
  },
};
