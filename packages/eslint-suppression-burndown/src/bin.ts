#!/usr/bin/env node
import { main } from "./cli.js";
import { createGitHistory } from "./history.js";

const outcome = main(process.argv.slice(2), {
  history: createGitHistory(process.cwd()),
  now: () => new Date(),
});
process.stdout.write(outcome.stdout);
process.stderr.write(outcome.stderr);
process.exitCode = outcome.exitCode;
