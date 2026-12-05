#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { main } from "./cli.js";
import { createGitHistory } from "./history.js";

const cwd = process.cwd();

const readWorkingFile = (path: string): string | undefined => {
  try {
    return readFileSync(join(cwd, path), "utf8");
  } catch {
    return undefined;
  }
};

const outcome = main(process.argv.slice(2), {
  history: createGitHistory(cwd, readWorkingFile),
  now: () => new Date(),
});
process.stdout.write(outcome.stdout);
process.stderr.write(outcome.stderr);
process.exitCode = outcome.exitCode;
