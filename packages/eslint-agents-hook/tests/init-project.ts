import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { main } from "../src/cli.js";
import { createEslintFileLinter } from "../src/lint/eslint-file-linter.js";
import { createFixtureProject } from "./fixture-project.js";

export const installedPackage = {
  "node_modules/eslint-agents-hook/package.json": JSON.stringify({
    name: "eslint-agents-hook",
    bin: { "eslint-agents-hook": "./dist/bin.js" },
  }),
};

export const claudeHandler = {
  type: "command",
  command: "node",
  args: [
    "${CLAUDE_PROJECT_DIR}/node_modules/eslint-agents-hook/dist/bin.js",
    "--harness",
    "claude",
  ],
};

export const claudeHook = { matcher: "Edit|Write", hooks: [claudeHandler] };

export const claudeStopHook = { hooks: [claudeHandler] };

export const claudeHooks = (handler: Readonly<Record<string, unknown>> = claudeHandler) => ({
  PostToolUse: [{ ...claudeHook, hooks: [handler] }],
  Stop: [{ hooks: [handler] }],
});

export const geminiHook = {
  matcher: "write_file|replace",
  hooks: [
    {
      name: "eslint-agents-hook",
      type: "command",
      command:
        "node $GEMINI_PROJECT_DIR/node_modules/eslint-agents-hook/dist/bin.js --harness gemini",
    },
  ],
};

export async function init(projectDir: string, argv: readonly string[]) {
  const outcome = await main(["init", ...argv], {
    cwd: projectDir,
    env: {},
    readStdin: () => Promise.resolve(""),
    createLinter: createEslintFileLinter,
  });
  return outcome;
}

export async function readSettings(project: string, path: string): Promise<unknown> {
  const text = await readFile(join(project, path), "utf8");
  return JSON.parse(text);
}

export async function projectWithSettings(path: string, settings: unknown): Promise<string> {
  const project = await createFixtureProject({
    ...installedPackage,
    [path]: JSON.stringify(settings),
  });
  return project;
}
