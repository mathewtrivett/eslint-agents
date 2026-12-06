import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { eslintFileLinter } from "../src/lint/eslint-file-linter.js";
import { createFixtureProject, readHookEvent } from "./fixture-project.js";
import { claudeEvent, runCommand, varShipping } from "./hook-runner.js";

describe("hook failures", () => {
  it("exits 1 when stdin is not JSON", async () => {
    const outcome = await runCommand(["--harness", "claude"], "not json");

    expect(outcome.exitCode).toBe(1);
    expect(outcome.stdout).toBe("");
    expect(outcome.stderr).toMatch(/^eslint-agents-hook: the hook event on stdin is not JSON/);
  });

  it("exits 1 when ESLint is not installed", async () => {
    const project = await createFixtureProject({ "src/shipping.js": varShipping });
    const stdin = await readHookEvent(claudeEvent, project, {
      file_path: join(project, "src/shipping.js"),
    });
    const missingEslint = eslintFileLinter(() =>
      Promise.reject(
        Object.assign(new Error("Cannot find package 'eslint'"), { code: "ERR_MODULE_NOT_FOUND" }),
      ),
    );

    const outcome = await runCommand(["--harness", "claude"], stdin, {}, missingEslint);

    expect(outcome).toStrictEqual({
      exitCode: 1,
      stdout: "",
      stderr: `eslint-agents-hook: eslint is not installed in ${project}.\n`,
    });
  });

  it.each(["cursor", "aider"])("says --harness %s is not supported yet", async (name) => {
    const outcome = await runCommand(["--harness", name], "{}");

    expect(outcome.exitCode).toBe(1);
    expect(outcome.stdout).toBe("");
    expect(outcome.stderr).toMatch(/^eslint-agents-hook: /);
    expect(outcome.stderr).toContain(
      `--harness ${name} is not supported yet. Supported harnesses: claude, codex, gemini.`,
    );
  });

  it("asks for a harness when none is passed", async () => {
    const outcome = await runCommand([], "{}");

    expect(outcome.exitCode).toBe(1);
    expect(outcome.stderr).toMatch(/Pass exactly one --harness\./);
  });
});

describe("arguments", () => {
  it.each([[["--help"]], [["init", "--help"]]])("prints the help for %j", async (argv) => {
    const outcome = await runCommand(argv, "{}");

    expect(outcome).toMatchObject({ exitCode: 0, stderr: "" });
    expect(outcome.stdout).toContain("--harness <harness>");
  });

  it.each([
    [["--harness", "claude", "--only", ""], "--only takes a value."],
    [["--harness", "claude", "--config", ""], "--config takes a value."],
    [
      ["--harness", "claude", "--suppressions-location", ""],
      "--suppressions-location takes a value.",
    ],
    [["init", "--config", ""], "--config takes a value."],
    [["--harness", "claude", "--dry-run"], "unknown option '--dry-run'"],
    [["init", "--harness", "claude", "extra"], "too many arguments for 'init'"],
    [["--harness", "claude", "--max-messages", "1e1"], "--max-messages takes a positive integer."],
    [["--harness", "claude", "--max-messages", "0"], "--max-messages takes a positive integer."],
  ])("rejects %j", async (argv, reason) => {
    const outcome = await runCommand(argv, "{}");

    expect(outcome.exitCode).toBe(1);
    expect(outcome.stdout).toBe("");
    expect(outcome.stderr).toContain(reason);
  });
});
