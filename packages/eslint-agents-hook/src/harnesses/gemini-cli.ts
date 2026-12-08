import { posix } from "node:path";

import type { Harness } from "../harness.js";
import { packageName } from "../package-name.js";
import { readToolInputFilePath } from "../tool-event.js";
import { additionalContext, reportAs } from "./hook-output.js";

const name = "gemini";
const hookEventName = "AfterTool";
const projectDirVariable = "GEMINI_PROJECT_DIR";

export const geminiCli: Harness = {
  name,
  adapter: {
    readEvent: readToolInputFilePath({ variable: projectDirVariable }),
    report: reportAs(additionalContext(hookEventName)),
  },
  installation: {
    settingsPath: posix.join(".gemini", "settings.json"),
    events: [{ event: hookEventName, matcher: "write_file|replace" }],
    handler: (binPath, hookArguments) => ({
      name: packageName,
      type: "command",
      command: [`node $${projectDirVariable}/${binPath}`, "--harness", name, ...hookArguments].join(
        " ",
      ),
    }),
  },
};
