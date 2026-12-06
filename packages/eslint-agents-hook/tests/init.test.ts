import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { createFixtureProject } from "./fixture-project.js";
import {
  claudeHandler,
  claudeHook,
  geminiHook,
  init,
  installedPackage,
  readSettings,
} from "./init-project.js";

describe("init", () => {
  it("creates .claude/settings.json with a PostToolUse hook", async () => {
    const project = await createFixtureProject(installedPackage);

    const outcome = await init(project, ["--harness", "claude"]);

    expect(outcome).toStrictEqual({
      exitCode: 0,
      stdout: ".claude/settings.json now runs eslint-agents-hook.\n",
      stderr: "",
    });
    await expect(readSettings(project, ".claude/settings.json")).resolves.toStrictEqual({
      hooks: { PostToolUse: [claudeHook] },
    });
  });

  it("fills an empty .gemini/settings.json with an AfterTool hook", async () => {
    const project = await createFixtureProject({
      ...installedPackage,
      ".gemini/settings.json": "",
    });

    const outcome = await init(project, ["--harness", "gemini"]);

    expect(outcome.exitCode).toBe(0);
    await expect(readSettings(project, ".gemini/settings.json")).resolves.toStrictEqual({
      hooks: { AfterTool: [geminiHook] },
    });
  });

  it("installs every supported harness when none is passed", async () => {
    const project = await createFixtureProject(installedPackage);

    const outcome = await init(project, []);

    expect(outcome.exitCode).toBe(0);
    expect(existsSync(join(project, ".claude/settings.json"))).toBe(true);
    expect(existsSync(join(project, ".gemini/settings.json"))).toBe(true);
  });

  it("points at the package where a workspace hoisted it", async () => {
    const root = await createFixtureProject({ ...installedPackage, "apps/web/index.js": "" });
    const projectDir = join(root, "apps/web");

    await init(projectDir, ["--harness", "claude"]);

    await expect(readSettings(projectDir, ".claude/settings.json")).resolves.toStrictEqual({
      hooks: {
        PostToolUse: [
          {
            ...claudeHook,
            hooks: [
              {
                ...claudeHandler,
                args: [
                  "${CLAUDE_PROJECT_DIR}/../../node_modules/eslint-agents-hook/dist/bin.js",
                  "--harness",
                  "claude",
                ],
              },
            ],
          },
        ],
      },
    });
  });

  it("fails and writes nothing when the package is not installed", async () => {
    const project = await createFixtureProject();

    const outcome = await init(project, ["--harness", "claude"]);

    expect(outcome.exitCode).toBe(1);
    expect(outcome.stderr).toMatch(/eslint-agents-hook is not installed in /);
    expect(existsSync(join(project, ".claude"))).toBe(false);
  });

  it("writes the hook options into the Claude Code hook's args", async () => {
    const project = await createFixtureProject(installedPackage);

    await init(project, [
      "--harness",
      "claude",
      "--only",
      "no-var",
      "--max-messages",
      "5",
      "--config",
      "lint/agents.config.js",
      "--suppressions-location",
      "lint/suppressions.json",
    ]);

    await expect(readSettings(project, ".claude/settings.json")).resolves.toStrictEqual({
      hooks: {
        PostToolUse: [
          {
            ...claudeHook,
            hooks: [
              {
                ...claudeHandler,
                args: [
                  ...claudeHandler.args,
                  "--only",
                  "no-var",
                  "--max-messages",
                  "5",
                  "--config",
                  "lint/agents.config.js",
                  "--suppressions-location",
                  "lint/suppressions.json",
                ],
              },
            ],
          },
        ],
      },
    });
  });

  it("writes the hook options into the Gemini CLI hook's command, unquoted", async () => {
    const project = await createFixtureProject(installedPackage);

    await init(project, ["--harness", "gemini", "--config", "lint/agents.config.js"]);

    const [handler] = geminiHook.hooks;
    await expect(readSettings(project, ".gemini/settings.json")).resolves.toStrictEqual({
      hooks: {
        AfterTool: [
          {
            ...geminiHook,
            hooks: [{ ...handler, command: `${handler?.command} --config lint/agents.config.js` }],
          },
        ],
      },
    });
  });

  it("installs each harness once when --harness repeats", async () => {
    const project = await createFixtureProject(installedPackage);

    const outcome = await init(project, ["--harness", "claude", "--harness", "claude"]);

    expect(outcome.stdout).toBe(".claude/settings.json now runs eslint-agents-hook.\n");
    await expect(readSettings(project, ".claude/settings.json")).resolves.toStrictEqual({
      hooks: { PostToolUse: [claudeHook] },
    });
  });

  it("rejects an option value it cannot write into a command", async () => {
    const project = await createFixtureProject(installedPackage);

    const outcome = await init(project, ["--harness", "gemini", "--config", "my config.js"]);

    expect(outcome.exitCode).toBe(1);
    expect(outcome.stderr).toContain("cannot contain spaces");
    expect(existsSync(join(project, ".gemini"))).toBe(false);
  });

  it("prints the resulting JSON and writes nothing with --dry-run", async () => {
    const project = await createFixtureProject(installedPackage);

    const outcome = await init(project, ["--harness", "claude", "--dry-run"]);

    const expected = JSON.stringify({ hooks: { PostToolUse: [claudeHook] } }, null, 2);
    expect(outcome).toStrictEqual({
      exitCode: 0,
      stdout: `.claude/settings.json\n${expected}\n\n`,
      stderr: "",
    });
    expect(existsSync(join(project, ".claude"))).toBe(false);
  });

  it("says the hook is present with --dry-run instead of printing the JSON", async () => {
    const project = await createFixtureProject(installedPackage);
    await init(project, ["--harness", "claude"]);

    const outcome = await init(project, ["--harness", "claude", "--dry-run"]);

    expect(outcome.stdout).toBe(".claude/settings.json already runs eslint-agents-hook.\n");
  });

  it("leaves a file it cannot read as JSON untouched", async () => {
    const project = await createFixtureProject({
      ...installedPackage,
      ".claude/settings.json": "{ not json",
    });

    const outcome = await init(project, ["--harness", "claude"]);

    expect(outcome.exitCode).toBe(1);
    expect(outcome.stderr).toMatch(/^\.claude\/settings\.json: /);
    await expect(readFile(join(project, ".claude/settings.json"), "utf8")).resolves.toBe(
      "{ not json",
    );
  });

  it("says Cursor is not supported yet", async () => {
    const project = await createFixtureProject(installedPackage);

    const outcome = await init(project, ["--harness", "cursor"]);

    expect(outcome.exitCode).toBe(1);
    expect(outcome.stderr).toMatch(/--harness cursor is not supported yet/);
  });
});
