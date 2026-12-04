import { posix } from "node:path";

import type { Harness } from "../harness.js";
import { isRecord } from "../json.js";
import { packageName } from "../package-name.js";
import { readToolInputFilePath } from "../tool-event.js";
import { reportAsAdditionalContext } from "./additional-context.js";

const hookEventName = "PostToolUse";
const projectDirVariable = "CLAUDE_PROJECT_DIR";

const commandParts = (entry: Readonly<Record<string, unknown>>): readonly unknown[] => [
  entry.command,
  ...(Array.isArray(entry.args) ? entry.args : []),
];

export const claudeCode: Harness = {
  name: "claude",
  adapter: {
    readEvent: readToolInputFilePath(projectDirVariable),
    report: reportAsAdditionalContext(hookEventName),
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
    isHandler: (entry) =>
      isRecord(entry) &&
      commandParts(entry).some((part) => typeof part === "string" && part.includes(packageName)),
  },
};
