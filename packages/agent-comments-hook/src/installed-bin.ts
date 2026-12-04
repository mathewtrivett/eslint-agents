import { posix } from "node:path";

import packageJson from "../package.json" with { type: "json" };

export const installedBinPath = posix.join(
  "node_modules",
  packageJson.name,
  packageJson.bin["agent-comments-hook"],
);
