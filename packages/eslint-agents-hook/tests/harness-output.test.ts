import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { createFixtureProject, readHookEvent } from "./fixture-project.js";
import {
  additionalContext,
  blockReason,
  claudeEvent,
  cleanShipping,
  geminiEvent,
  runCommand,
  silent,
  varError,
  varShipping,
} from "./hook-runner.js";

describe("Claude Code PostToolUse", () => {
  it("exits 0 with the errors as a block reason on stdout", async () => {
    const project = await createFixtureProject({ "src/shipping.js": varShipping });
    const stdin = await readHookEvent(claudeEvent, project, {
      file_path: join(project, "src/shipping.js"),
    });

    const outcome = await runCommand(["--harness", "claude"], stdin);

    expect(outcome).toStrictEqual(blockReason(varError));
  });

  it("exits 0 with no output when the file has no errors", async () => {
    const project = await createFixtureProject({ "src/shipping.js": cleanShipping });
    const stdin = await readHookEvent(claudeEvent, project, {
      file_path: join(project, "src/shipping.js"),
    });

    const outcome = await runCommand(["--harness", "claude"], stdin);

    expect(outcome).toStrictEqual(silent);
  });

  it("resolves a relative file_path against the event's cwd", async () => {
    const project = await createFixtureProject({ "src/shipping.js": varShipping });
    const stdin = await readHookEvent(claudeEvent, project, { file_path: "src/shipping.js" });

    const outcome = await runCommand(["--harness", "claude"], stdin);

    expect(outcome).toStrictEqual(blockReason(varError));
  });

  it("lints from CLAUDE_PROJECT_DIR when the agent has moved into a subdirectory", async () => {
    const project = await createFixtureProject({ "packages/lib/shipping.js": varShipping });
    const cwd = join(project, "packages/app");
    const stdin = await readHookEvent(claudeEvent, cwd, { file_path: "../lib/shipping.js" });

    const outcome = await runCommand(["--harness", "claude"], stdin, {
      CLAUDE_PROJECT_DIR: project,
    });

    expect(outcome).toStrictEqual(
      blockReason("packages/lib/shipping.js:1 no-var Unexpected var, use let or const instead."),
    );
  });
});

describe("Gemini CLI AfterTool", () => {
  it("exits 0 with the errors as additional context on stdout", async () => {
    const project = await createFixtureProject({ "src/shipping.js": varShipping });
    const stdin = await readHookEvent(geminiEvent, project, { file_path: "src/shipping.js" });

    const outcome = await runCommand(["--harness", "gemini"], stdin);

    expect(outcome).toStrictEqual(additionalContext("AfterTool", varError));
  });

  it("lints from GEMINI_PROJECT_DIR when the event's cwd is a subdirectory", async () => {
    const project = await createFixtureProject({ "packages/lib/shipping.js": varShipping });
    const cwd = join(project, "packages/app");
    const stdin = await readHookEvent(geminiEvent, cwd, { file_path: "../lib/shipping.js" });

    const outcome = await runCommand(["--harness", "gemini"], stdin, {
      GEMINI_PROJECT_DIR: project,
    });

    expect(outcome).toStrictEqual(
      additionalContext(
        "AfterTool",
        "packages/lib/shipping.js:1 no-var Unexpected var, use let or const instead.",
      ),
    );
  });

  it("writes one JSON object to stdout for errors", async () => {
    const project = await createFixtureProject({ "src/shipping.js": varShipping });
    const stdin = await readHookEvent(geminiEvent, project, { file_path: "src/shipping.js" });

    const outcome = await runCommand(["--harness", "gemini"], stdin);

    expect(outcome.exitCode).toBe(0);
    expect(JSON.parse(outcome.stdout)).toBeTypeOf("object");
  });

  it.each([
    ["no errors", { "src/shipping.js": cleanShipping }, "src/shipping.js"],
    ["an unlinted file", { "notes.md": "# Notes\n" }, "notes.md"],
    ["a missing file", {}, "src/deleted.js"],
  ])("writes nothing to stdout for %s", async (_, files, filePath) => {
    const project = await createFixtureProject(files);
    const stdin = await readHookEvent(geminiEvent, project, { file_path: filePath });

    const outcome = await runCommand(["--harness", "gemini"], stdin);

    expect(outcome).toMatchObject({ exitCode: 0, stdout: "" });
  });

  it.each([
    ["stdin that is not JSON", "not json"],
    ["an event with no cwd", "{}"],
  ])("writes nothing to stdout for %s", async (_, stdin) => {
    const outcome = await runCommand(["--harness", "gemini"], stdin);

    expect(outcome.exitCode).toBe(1);
    expect(outcome.stdout).toBe("");
  });
});
