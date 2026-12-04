import { join } from "node:path";

import { describe, expect, it, vi } from "vitest";

import { main } from "../src/cli.js";
import { createEslintFileLinter } from "../src/lint/eslint-file-linter.js";
import type { FileLinter } from "../src/lint/file-linter.js";
import type { Environment } from "../src/tool-event.js";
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

const silent = { exitCode: 0, stdout: "", stderr: "" };

const blockReason = (feedback: string) => ({
  exitCode: 0,
  stdout: JSON.stringify({ decision: "block", reason: feedback }),
  stderr: "",
});

const additionalContext = (hookEventName: string, feedback: string) => ({
  exitCode: 0,
  stdout: JSON.stringify({ hookSpecificOutput: { hookEventName, additionalContext: feedback } }),
  stderr: "",
});

async function runCommand(argv: readonly string[], stdin: string, env: Environment = {}) {
  const outcome = await main(argv, {
    cwd: process.cwd(),
    env,
    readStdin: async () => stdin,
    createLinter: createEslintFileLinter,
  });
  return outcome;
}

describe("Claude Code PostToolUse", () => {
  it("exits 0 with the errors as a block reason on stdout", async () => {
    const project = await createFixtureProject({ "src/widget.js": commentedWidget });
    const stdin = await readHookEvent(claudeEvent, project, join(project, "src/widget.js"));

    const outcome = await runCommand(["--harness", "claude"], stdin);

    expect(outcome).toEqual(blockReason(commentError));
  });

  it("exits 0 with no output when the file has no errors", async () => {
    const project = await createFixtureProject({ "src/widget.js": cleanWidget });
    const stdin = await readHookEvent(claudeEvent, project, join(project, "src/widget.js"));

    const outcome = await runCommand(["--harness", "claude"], stdin);

    expect(outcome).toEqual(silent);
  });

  it("resolves a relative file_path against the event's cwd", async () => {
    const project = await createFixtureProject({ "src/widget.js": commentedWidget });
    const stdin = await readHookEvent(claudeEvent, project, "src/widget.js");

    const outcome = await runCommand(["--harness", "claude"], stdin);

    expect(outcome).toEqual(blockReason(commentError));
  });

  it("lints from CLAUDE_PROJECT_DIR when the agent has moved into a subdirectory", async () => {
    const project = await createFixtureProject({ "packages/lib/widget.js": commentedWidget });
    const cwd = join(project, "packages/app");
    const stdin = await readHookEvent(claudeEvent, cwd, "../lib/widget.js");

    const outcome = await runCommand(["--harness", "claude"], stdin, {
      CLAUDE_PROJECT_DIR: project,
    });

    expect(outcome).toEqual(
      blockReason(
        "packages/lib/widget.js:2 agent-comments/no-comments Comments are not allowed here.",
      ),
    );
  });
});

describe("Gemini CLI AfterTool", () => {
  it("exits 0 with the errors as additional context on stdout", async () => {
    const project = await createFixtureProject({ "src/widget.js": commentedWidget });
    const stdin = await readHookEvent(geminiEvent, project, "src/widget.js");

    const outcome = await runCommand(["--harness", "gemini"], stdin);

    expect(outcome).toEqual(additionalContext("AfterTool", commentError));
  });

  it("lints from GEMINI_PROJECT_DIR when the event's cwd is a subdirectory", async () => {
    const project = await createFixtureProject({ "packages/lib/widget.js": commentedWidget });
    const cwd = join(project, "packages/app");
    const stdin = await readHookEvent(geminiEvent, cwd, "../lib/widget.js");

    const outcome = await runCommand(["--harness", "gemini"], stdin, {
      GEMINI_PROJECT_DIR: project,
    });

    expect(outcome).toEqual(
      additionalContext(
        "AfterTool",
        "packages/lib/widget.js:2 agent-comments/no-comments Comments are not allowed here.",
      ),
    );
  });

  it.each([
    ["errors", { "src/widget.js": commentedWidget }, "src/widget.js"],
    ["no errors", { "src/widget.js": cleanWidget }, "src/widget.js"],
    ["an unlinted file", { "notes.md": "# Notes\n" }, "notes.md"],
    ["a missing file", {}, "src/deleted.js"],
  ])("writes nothing or one JSON object to stdout for %s", async (_, files, filePath) => {
    const project = await createFixtureProject(files);
    const stdin = await readHookEvent(geminiEvent, project, filePath);

    const outcome = await runCommand(["--harness", "gemini"], stdin);

    expect(outcome.exitCode).toBe(0);
    expect(outcome.stdout === "" || typeof JSON.parse(outcome.stdout) === "object").toBe(true);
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

describe("files the hook skips", () => {
  it("skips an event without tool_input, without starting ESLint", async () => {
    const project = await createFixtureProject();
    const createLinter = vi.fn(createEslintFileLinter);

    const outcome = await main(["--harness", "claude"], {
      cwd: project,
      env: {},
      readStdin: async () => JSON.stringify({ cwd: project, hook_event_name: "PostToolUse" }),
      createLinter,
    });

    expect(outcome).toEqual(silent);
    expect(createLinter).not.toHaveBeenCalled();
  });

  it("does not lint the files the linter finds unlintable", async () => {
    const project = await createFixtureProject({ "src/widget.js": commentedWidget });
    const stdin = await readHookEvent(claudeEvent, project, join(project, "src/widget.js"));
    const lint = vi.fn<FileLinter["lint"]>();
    const linter: FileLinter = { lintableFiles: async () => [], lint };

    const outcome = await main(["--harness", "claude"], {
      cwd: project,
      env: {},
      readStdin: async () => stdin,
      createLinter: async () => linter,
    });

    expect(outcome).toEqual(silent);
    expect(lint).not.toHaveBeenCalled();
  });

  it.each([
    ["a file no config block matches", { "notes.md": "# Notes\n" }, "notes.md"],
    [
      "a file the config ignores",
      { "generated/widget.js": commentedWidget },
      "generated/widget.js",
    ],
    ["a file that no longer exists", {}, "src/deleted.js"],
  ])("skips %s", async (_, files, filePath) => {
    const project = await createFixtureProject(files);
    const stdin = await readHookEvent(claudeEvent, project, join(project, filePath));

    const outcome = await runCommand(["--harness", "claude"], stdin);

    expect(outcome).toEqual(silent);
  });
});

describe("which errors are reported", () => {
  const varWidget = ["var rate = 4;", "export const price = (kilos) => kilos * rate;", ""].join(
    "\n",
  );
  const varError = "src/widget.js:1 no-var Unexpected var, use let or const instead.";

  it("reports every rule's errors by default", async () => {
    const project = await createFixtureProject({ "src/widget.js": varWidget });
    const stdin = await readHookEvent(claudeEvent, project, join(project, "src/widget.js"));

    const outcome = await runCommand(["--harness", "claude"], stdin);

    expect(outcome).toEqual(blockReason(varError));
  });

  it("leaves out warnings", async () => {
    const unusedWidget = ["const unused = 1;", cleanWidget].join("\n");
    const project = await createFixtureProject({ "src/widget.js": unusedWidget });
    const stdin = await readHookEvent(claudeEvent, project, join(project, "src/widget.js"));

    const outcome = await runCommand(["--harness", "claude"], stdin);

    expect(outcome).toEqual(silent);
  });

  it("leaves out rules outside the namespace passed with --only", async () => {
    const project = await createFixtureProject({ "src/widget.js": varWidget });
    const stdin = await readHookEvent(claudeEvent, project, join(project, "src/widget.js"));

    const outcome = await runCommand(["--harness", "claude", "--only", "agent-comments"], stdin);

    expect(outcome).toEqual(silent);
  });

  it("reports the namespace passed with --only", async () => {
    const project = await createFixtureProject({ "src/widget.js": commentedWidget });
    const stdin = await readHookEvent(geminiEvent, project, "src/widget.js");

    const outcome = await runCommand(["--harness", "gemini", "--only", "agent-comments"], stdin);

    expect(outcome).toEqual(additionalContext("AfterTool", commentError));
  });

  it("reports the rule passed with --only", async () => {
    const project = await createFixtureProject({ "src/widget.js": varWidget });
    const stdin = await readHookEvent(claudeEvent, project, join(project, "src/widget.js"));

    const outcome = await runCommand(["--harness", "claude", "--only", "no-var"], stdin);

    expect(outcome).toEqual(blockReason(varError));
  });

  it("lists the first --max-messages errors, then how many more there are", async () => {
    const chattyWidget = ["// one", "// two", "// three", cleanWidget].join("\n");
    const project = await createFixtureProject({ "src/widget.js": chattyWidget });
    const stdin = await readHookEvent(claudeEvent, project, join(project, "src/widget.js"));

    const outcome = await runCommand(["--harness", "claude", "--max-messages", "2"], stdin);

    expect(outcome).toEqual(
      blockReason(
        [
          "src/widget.js:1 agent-comments/no-comments Comments are not allowed here.",
          "src/widget.js:2 agent-comments/no-comments Comments are not allowed here.",
          "+1 more",
        ].join("\n"),
      ),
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

    expect(outcome).toEqual(silent);
  });
});

describe("hook failures", () => {
  it("exits 1 when stdin is not JSON", async () => {
    const outcome = await runCommand(["--harness", "claude"], "not json");

    expect(outcome.exitCode).toBe(1);
    expect(outcome.stdout).toBe("");
    expect(outcome.stderr).toMatch(/^eslint-agents-hook: the hook event on stdin is not JSON/);
  });

  it.each(["cursor", "codex", "aider"])("says --harness %s is not supported yet", async (name) => {
    const outcome = await runCommand(["--harness", name], "{}");

    expect(outcome).toEqual({
      exitCode: 1,
      stdout: "",
      stderr: `eslint-agents-hook: --harness ${name} is not supported yet. Supported harnesses: claude, gemini.\n`,
    });
  });

  it("asks for a harness when none is passed", async () => {
    const outcome = await runCommand([], "{}");

    expect(outcome.exitCode).toBe(1);
    expect(outcome.stderr).toMatch(/Pass exactly one --harness\./);
  });
});
