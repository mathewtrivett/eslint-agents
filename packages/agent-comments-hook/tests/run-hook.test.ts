import { join } from "node:path";

import { describe, expect, it, vi } from "vitest";

import { main } from "../src/cli.js";
import type { FileLinter } from "../src/lint/file-linter.js";
import { createEslintFileLinter } from "../src/lint/eslint-file-linter.js";
import { createFixtureProject, readHookEvent } from "./fixture-project.js";

const commentedWidget = [
  "export function widget() {",
  "  // narration",
  "  return 1;",
  "}",
  "",
].join("\n");

const cleanWidget = ["export function widget() {", "  return 1;", "}", ""].join("\n");

const claudeEvent = "claude-code-post-tool-use.json";
const geminiEvent = "gemini-cli-after-tool.json";

const commentError = "src/widget.js:2 agent-comments/no-comments Comments are not allowed here.";

async function runCommand(argv: readonly string[], stdin: string) {
  const outcome = await main(argv, {
    cwd: process.cwd(),
    readStdin: async () => stdin,
    createLinter: createEslintFileLinter,
  });
  return outcome;
}

describe("Claude Code PostToolUse", () => {
  it("exits 2 with the errors on stderr and nothing on stdout", async () => {
    const project = await createFixtureProject({ "src/widget.js": commentedWidget });
    const stdin = await readHookEvent(claudeEvent, project, join(project, "src/widget.js"));

    const outcome = await runCommand(["--harness", "claude"], stdin);

    expect(outcome).toEqual({ exitCode: 2, stdout: "", stderr: `${commentError}\n` });
  });

  it("exits 0 with no output when the file has no errors", async () => {
    const project = await createFixtureProject({ "src/widget.js": cleanWidget });
    const stdin = await readHookEvent(claudeEvent, project, join(project, "src/widget.js"));

    const outcome = await runCommand(["--harness", "claude"], stdin);

    expect(outcome).toEqual({ exitCode: 0, stdout: "", stderr: "" });
  });
});

describe("Gemini CLI AfterTool", () => {
  it("exits 0 with the errors as additional context on stdout", async () => {
    const project = await createFixtureProject({ "src/widget.js": commentedWidget });
    const stdin = await readHookEvent(geminiEvent, project, "src/widget.js");

    const outcome = await runCommand(["--harness", "gemini"], stdin);

    expect(outcome.exitCode).toBe(0);
    expect(outcome.stderr).toBe("");
    expect(JSON.parse(outcome.stdout)).toEqual({
      hookSpecificOutput: { hookEventName: "AfterTool", additionalContext: commentError },
    });
  });

  it("exits 0 with no output when the file has no errors", async () => {
    const project = await createFixtureProject({ "src/widget.js": cleanWidget });
    const stdin = await readHookEvent(geminiEvent, project, "src/widget.js");

    const outcome = await runCommand(["--harness", "gemini"], stdin);

    expect(outcome).toEqual({ exitCode: 0, stdout: "", stderr: "" });
  });
});

describe("files the hook skips", () => {
  it("skips a file whose extension is not linted, without starting ESLint", async () => {
    const project = await createFixtureProject({ "notes.md": "# Notes\n" });
    const stdin = await readHookEvent(claudeEvent, project, join(project, "notes.md"));
    const createLinter = vi.fn(createEslintFileLinter);

    const outcome = await main(["--harness", "claude"], {
      cwd: project,
      readStdin: async () => stdin,
      createLinter,
    });

    expect(outcome).toEqual({ exitCode: 0, stdout: "", stderr: "" });
    expect(createLinter).not.toHaveBeenCalled();
  });

  it("skips a file the project's ESLint config ignores", async () => {
    const project = await createFixtureProject({ "generated/widget.js": commentedWidget });
    const stdin = await readHookEvent(claudeEvent, project, join(project, "generated/widget.js"));
    const lint = vi.fn<FileLinter["lint"]>();
    const linter: FileLinter = { isIgnored: async () => true, lint };

    const outcome = await main(["--harness", "claude"], {
      cwd: project,
      readStdin: async () => stdin,
      createLinter: async () => linter,
    });

    expect(outcome).toEqual({ exitCode: 0, stdout: "", stderr: "" });
    expect(lint).not.toHaveBeenCalled();
  });

  it("finds the ignored file through ESLint's own ignores", async () => {
    const project = await createFixtureProject({ "generated/widget.js": commentedWidget });
    const stdin = await readHookEvent(claudeEvent, project, join(project, "generated/widget.js"));

    const outcome = await runCommand(["--harness", "claude"], stdin);

    expect(outcome).toEqual({ exitCode: 0, stdout: "", stderr: "" });
  });

  it("skips a file that no longer exists", async () => {
    const project = await createFixtureProject();
    const stdin = await readHookEvent(claudeEvent, project, join(project, "src/deleted.js"));

    const outcome = await runCommand(["--harness", "claude"], stdin);

    expect(outcome).toEqual({ exitCode: 0, stdout: "", stderr: "" });
  });

  it("lints extensions passed with --extensions", async () => {
    const project = await createFixtureProject({ "src/widget.js": commentedWidget });
    const stdin = await readHookEvent(claudeEvent, project, join(project, "src/widget.js"));

    const outcome = await runCommand(["--harness", "claude", "--extensions", ".ts"], stdin);

    expect(outcome).toEqual({ exitCode: 0, stdout: "", stderr: "" });
  });
});

describe("which errors are reported", () => {
  const unusedWidget = ["const unused = 1;", cleanWidget].join("\n");

  it("reports only agent-comments rules by default", async () => {
    const project = await createFixtureProject({ "src/widget.js": unusedWidget });
    const stdin = await readHookEvent(claudeEvent, project, join(project, "src/widget.js"));

    const outcome = await runCommand(["--harness", "claude"], stdin);

    expect(outcome).toEqual({ exitCode: 0, stdout: "", stderr: "" });
  });

  it("reports every rule with --all", async () => {
    const project = await createFixtureProject({ "src/widget.js": unusedWidget });
    const stdin = await readHookEvent(claudeEvent, project, join(project, "src/widget.js"));

    const outcome = await runCommand(["--harness", "claude", "--all"], stdin);

    expect(outcome.exitCode).toBe(2);
    expect(outcome.stderr).toMatch(/^src\/widget\.js:1 no-unused-vars /);
  });

  it("reports the plugins passed with --only", async () => {
    const project = await createFixtureProject({ "src/widget.js": commentedWidget });
    const stdin = await readHookEvent(claudeEvent, project, join(project, "src/widget.js"));

    const outcome = await runCommand(["--harness", "claude", "--only", "jsdoc"], stdin);

    expect(outcome).toEqual({ exitCode: 0, stdout: "", stderr: "" });
  });

  it("lists the first --max-messages errors, then how many more there are", async () => {
    const chattyWidget = ["// one", "// two", "// three", cleanWidget].join("\n");
    const project = await createFixtureProject({ "src/widget.js": chattyWidget });
    const stdin = await readHookEvent(claudeEvent, project, join(project, "src/widget.js"));

    const outcome = await runCommand(["--harness", "claude", "--max-messages", "2"], stdin);

    expect(outcome.stderr).toBe(
      [
        "src/widget.js:1 agent-comments/no-comments Comments are not allowed here.",
        "src/widget.js:2 agent-comments/no-comments Comments are not allowed here.",
        "+1 more",
        "",
      ].join("\n"),
    );
  });

  it("leaves out errors recorded in eslint-suppressions.json", async () => {
    const suppressions = { "src/widget.js": { "agent-comments/no-comments": { count: 1 } } };
    const project = await createFixtureProject({
      "src/widget.js": commentedWidget,
      "eslint-suppressions.json": JSON.stringify(suppressions),
    });
    const stdin = await readHookEvent(claudeEvent, project, join(project, "src/widget.js"));

    const outcome = await runCommand(["--harness", "claude"], stdin);

    expect(outcome).toEqual({ exitCode: 0, stdout: "", stderr: "" });
  });
});

describe("hook failures", () => {
  it("exits 1 when stdin is not JSON", async () => {
    const outcome = await runCommand(["--harness", "claude"], "not json");

    expect(outcome.exitCode).toBe(1);
    expect(outcome.stdout).toBe("");
    expect(outcome.stderr).toMatch(/^agent-comments-hook: the hook event on stdin is not JSON/);
  });

  it.each(["cursor", "codex"])("says --harness %s is not supported yet", async (name) => {
    const outcome = await runCommand(["--harness", name], "{}");

    expect(outcome).toEqual({
      exitCode: 1,
      stdout: "",
      stderr: `agent-comments-hook: --harness ${name} is not supported yet. Supported harnesses: claude, gemini.\n`,
    });
  });

  it("asks for a harness when none is passed", async () => {
    const outcome = await runCommand([], "{}");

    expect(outcome.exitCode).toBe(1);
    expect(outcome.stderr).toMatch(/Pass exactly one --harness\./);
  });
});
