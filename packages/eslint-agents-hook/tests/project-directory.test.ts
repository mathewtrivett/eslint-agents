import { rm, symlink } from "node:fs/promises";
import { join } from "node:path";

import { describe, expect, it, vi } from "vitest";

import { createEslintFileLinter } from "../src/lint/eslint-file-linter.js";
import type { CreateFileLinter } from "../src/lint/file-linter.js";
import { createFixtureProject, eslintConfig, readHookEvent } from "./fixture-project.js";
import {
  blockReason,
  claudeEvent,
  cleanShipping,
  runCommand,
  silent,
  varError,
  varShipping,
} from "./hook-runner.js";

describe("files the hook skips", () => {
  it("skips an event without tool_input, without starting ESLint", async () => {
    const project = await createFixtureProject();
    const createLinter = vi.fn<CreateFileLinter>(createEslintFileLinter);
    const stdin = JSON.stringify({ cwd: project, hook_event_name: "PostToolUse" });

    const outcome = await runCommand(["--harness", "claude"], stdin, {}, createLinter);

    expect(outcome).toStrictEqual(silent);
    expect(createLinter).not.toHaveBeenCalled();
  });

  it("skips a file outside the project directory, without starting ESLint", async () => {
    const project = await createFixtureProject({ "sibling/shipping.js": varShipping });
    const projectDir = join(project, "app");
    const createLinter = vi.fn<CreateFileLinter>(createEslintFileLinter);
    const stdin = await readHookEvent(claudeEvent, projectDir, {
      file_path: "../sibling/shipping.js",
    });

    const outcome = await runCommand(
      ["--harness", "claude"],
      stdin,
      { CLAUDE_PROJECT_DIR: projectDir },
      createLinter,
    );

    expect(outcome).toStrictEqual(silent);
    expect(createLinter).not.toHaveBeenCalled();
  });

  it("skips a file outside the project directory that has no ESLint config", async () => {
    const project = await createFixtureProject({ "src/shipping.js": cleanShipping });
    const elsewhere = await createFixtureProject({ "shipping.js": varShipping });
    await rm(join(elsewhere, "eslint.config.js"));
    const stdin = await readHookEvent(claudeEvent, project, {
      file_path: join(elsewhere, "shipping.js"),
    });

    const outcome = await runCommand(["--harness", "claude"], stdin, {
      CLAUDE_PROJECT_DIR: project,
    });

    expect(outcome).toStrictEqual(silent);
  });

  it.each([
    ["a file no config block matches", { "notes.md": "# Notes\n" }, "notes.md"],
    [
      "a file the config ignores",
      { "generated/shipping.js": varShipping },
      "generated/shipping.js",
    ],
    ["a file that no longer exists", {}, "src/deleted.js"],
  ])("skips %s", async (_, files, filePath) => {
    const project = await createFixtureProject(files);
    const stdin = await readHookEvent(claudeEvent, project, { file_path: join(project, filePath) });

    const outcome = await runCommand(["--harness", "claude"], stdin);

    expect(outcome).toStrictEqual(silent);
  });
});

describe("the project directory", () => {
  const suppressVar = JSON.stringify({ "src/shipping.js": { "no-var": { count: 1 } } });

  it("is the Claude Code worktree the agent works in, under .claude/worktrees", async () => {
    const project = await createFixtureProject({
      "eslint-suppressions.json": suppressVar,
      ".claude/worktrees/w1/eslint.config.js": eslintConfig,
      ".claude/worktrees/w1/src/shipping.js": varShipping,
    });
    const cwd = join(project, ".claude/worktrees/w1/src");
    const stdin = await readHookEvent(claudeEvent, cwd, { file_path: "shipping.js" });

    const outcome = await runCommand(["--harness", "claude"], stdin, {
      CLAUDE_PROJECT_DIR: project,
    });

    expect(outcome).toStrictEqual(blockReason(varError));
  });

  it("is the event's cwd when it is outside CLAUDE_PROJECT_DIR", async () => {
    const project = await createFixtureProject();
    const worktree = await createFixtureProject({ "src/shipping.js": varShipping });
    const stdin = await readHookEvent(claudeEvent, worktree, { file_path: "src/shipping.js" });

    const outcome = await runCommand(["--harness", "claude"], stdin, {
      CLAUDE_PROJECT_DIR: project,
    });

    expect(outcome).toStrictEqual(blockReason(varError));
  });

  it("lints a file whose name starts with two dots", async () => {
    const project = await createFixtureProject({ "..shipping.js": varShipping });
    const stdin = await readHookEvent(claudeEvent, project, { file_path: "..shipping.js" });

    const outcome = await runCommand(["--harness", "claude"], stdin);

    expect(outcome).toStrictEqual(
      blockReason("..shipping.js:1 no-var Unexpected var, use let or const instead."),
    );
  });

  it("matches a file reached through a symlinked project directory", async () => {
    const project = await createFixtureProject({ "src/shipping.js": varShipping });
    const linked = `${project}-link`;
    await symlink(project, linked);
    const stdin = await readHookEvent(claudeEvent, linked, {
      file_path: join(project, "src/shipping.js"),
    });

    try {
      const outcome = await runCommand(["--harness", "claude"], stdin, {
        CLAUDE_PROJECT_DIR: linked,
      });

      expect(outcome).toStrictEqual(blockReason(varError));
    } finally {
      await rm(linked);
    }
  });
});

describe("the project root per file", () => {
  it("is CLAUDE_PROJECT_DIR for a file in it when the cwd is another directory", async () => {
    const project = await createFixtureProject({ "src/shipping.js": varShipping });
    const other = await createFixtureProject();
    const stdin = await readHookEvent(claudeEvent, other, {
      file_path: join(project, "src/shipping.js"),
    });

    const outcome = await runCommand(["--harness", "claude"], stdin, {
      CLAUDE_PROJECT_DIR: project,
    });

    expect(outcome).toStrictEqual(blockReason(varError));
  });

  it("exits 1 with a message when the event's cwd is not a directory", async () => {
    const project = await createFixtureProject({ "src/shipping.js": varShipping });
    const notADirectory = join(project, "src/shipping.js", "below");
    const stdin = await readHookEvent(claudeEvent, notADirectory, {
      file_path: join(project, "src/shipping.js"),
    });

    const outcome = await runCommand(["--harness", "claude"], stdin, {
      CLAUDE_PROJECT_DIR: join(project, "src/shipping.js", "root"),
    });

    expect(outcome.exitCode).toBe(1);
    expect(outcome.stdout).toBe("");
    expect(outcome.stderr).toMatch(/^eslint-agents-hook: ENOTDIR/);
  });
});
