#!/usr/bin/env node
import { text } from "node:stream/consumers";

import { main } from "./cli.js";
import { createEslintFileLinter } from "./lint/eslint-file-linter.js";

const outcome = await main(process.argv.slice(2), {
  cwd: process.cwd(),
  env: process.env,
  readStdin: () => text(process.stdin),
  createLinter: createEslintFileLinter,
});
process.stdout.write(outcome.stdout);
process.stderr.write(outcome.stderr);
process.exitCode = outcome.exitCode;
