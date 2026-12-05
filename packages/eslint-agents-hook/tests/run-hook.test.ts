import { mkdir, rm, symlink, writeFile } from "node:fs/promises";
import { join } from "node:path";

import { describe, expect, it, vi } from "vitest";

import { main } from "../src/cli.js";
import { createEslintFileLinter, eslintFileLinter } from "../src/lint/eslint-file-linter.js";
import type { CreateFileLinter } from "../src/lint/file-linter.js";
import type { Environment } from "../src/tool-event.js";
import { createFixtureProject, eslintConfig, readHookEvent } from "./fixture-project.js";

const varShipping = ["var rate = 4;", "export const price = (kilos) => kilos * rate;", ""].join(
  "\n",
);

const cleanShipping = ["const rate = 4;", "export const price = (kilos) => kilos * rate;", ""].join(
  "\n",
);

const commentedShipping = [
  "export function price(kilos) {",
  "  // four per kilo",
  "  return kilos * 4;",
  "}",
  "",
].join("\n");

const claudeEvent = "claude-code-post-tool-use.json";
const geminiEvent = "gemini-cli-after-tool.json";

const varError = "src/shipping.js:1 no-var Unexpected var, use let or const instead.";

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

async function runCommand(
  argv: readonly string[],
  stdin: string,
  env: Environment = {},
  createLinter: CreateFileLinter = createEslintFileLinter,
) {
  const outcome = await main(argv, {
    cwd: process.cwd(),
    env,
    readStdin: async () => stdin,
    createLinter,
  });
  return outcome;
}

describe("Claude Code PostToolUse", () => {
  it("exits 0 with the errors as a block reason on stdout", async () => {
    const project = await createFixtureProject({ "src/shipping.js": varShipping });
    const stdin = await readHookEvent(claudeEvent, project, join(project, "src/shipping.js"));

    const outcome = await runCommand(["--harness", "claude"], stdin);

    expect(outcome).toEqual(blockReason(varError));
  });

  it("exits 0 with no output when the file has no errors", async () => {
    const project = await createFixtureProject({ "src/shipping.js": cleanShipping });
    const stdin = await readHookEvent(claudeEvent, project, join(project, "src/shipping.js"));

    const outcome = await runCommand(["--harness", "claude"], stdin);

    expect(outcome).toEqual(silent);
  });

  it("resolves a relative file_path against the event's cwd", async () => {
    const project = await createFixtureProject({ "src/shipping.js": varShipping });
    const stdin = await readHookEvent(claudeEvent, project, "src/shipping.js");

    const outcome = await runCommand(["--harness", "claude"], stdin);

    expect(outcome).toEqual(blockReason(varError));
  });

  it("lints from CLAUDE_PROJECT_DIR when the agent has moved into a subdirectory", async () => {
    const project = await createFixtureProject({ "packages/lib/shipping.js": varShipping });
    const cwd = join(project, "packages/app");
    const stdin = await readHookEvent(claudeEvent, cwd, "../lib/shipping.js");

    const outcome = await runCommand(["--harness", "claude"], stdin, {
      CLAUDE_PROJECT_DIR: project,
    });

    expect(outcome).toEqual(
      blockReason("packages/lib/shipping.js:1 no-var Unexpected var, use let or const instead."),
    );
  });
});

describe("Gemini CLI AfterTool", () => {
  it("exits 0 with the errors as additional context on stdout", async () => {
    const project = await createFixtureProject({ "src/shipping.js": varShipping });
    const stdin = await readHookEvent(geminiEvent, project, "src/shipping.js");

    const outcome = await runCommand(["--harness", "gemini"], stdin);

    expect(outcome).toEqual(additionalContext("AfterTool", varError));
  });

  it("lints from GEMINI_PROJECT_DIR when the event's cwd is a subdirectory", async () => {
    const project = await createFixtureProject({ "packages/lib/shipping.js": varShipping });
    const cwd = join(project, "packages/app");
    const stdin = await readHookEvent(geminiEvent, cwd, "../lib/shipping.js");

    const outcome = await runCommand(["--harness", "gemini"], stdin, {
      GEMINI_PROJECT_DIR: project,
    });

    expect(outcome).toEqual(
      additionalContext(
        "AfterTool",
        "packages/lib/shipping.js:1 no-var Unexpected var, use let or const instead.",
      ),
    );
  });

  it("writes one JSON object to stdout for errors", async () => {
    const project = await createFixtureProject({ "src/shipping.js": varShipping });
    const stdin = await readHookEvent(geminiEvent, project, "src/shipping.js");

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
    const stdin = await readHookEvent(geminiEvent, project, filePath);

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

describe("files the hook skips", () => {
  it("skips an event without tool_input, without starting ESLint", async () => {
    const project = await createFixtureProject();
    const createLinter = vi.fn(createEslintFileLinter);
    const stdin = JSON.stringify({ cwd: project, hook_event_name: "PostToolUse" });

    const outcome = await runCommand(["--harness", "claude"], stdin, {}, createLinter);

    expect(outcome).toEqual(silent);
    expect(createLinter).not.toHaveBeenCalled();
  });

  it("skips a file outside the project directory, without starting ESLint", async () => {
    const project = await createFixtureProject({ "sibling/shipping.js": varShipping });
    const projectDir = join(project, "app");
    const createLinter = vi.fn(createEslintFileLinter);
    const stdin = await readHookEvent(claudeEvent, projectDir, "../sibling/shipping.js");

    const outcome = await runCommand(
      ["--harness", "claude"],
      stdin,
      { CLAUDE_PROJECT_DIR: projectDir },
      createLinter,
    );

    expect(outcome).toEqual(silent);
    expect(createLinter).not.toHaveBeenCalled();
  });

  it("skips a file outside the project directory that has no ESLint config", async () => {
    const project = await createFixtureProject({ "src/shipping.js": cleanShipping });
    const elsewhere = await createFixtureProject({ "shipping.js": varShipping });
    await rm(join(elsewhere, "eslint.config.js"));
    const stdin = await readHookEvent(claudeEvent, project, join(elsewhere, "shipping.js"));

    const outcome = await runCommand(["--harness", "claude"], stdin, {
      CLAUDE_PROJECT_DIR: project,
    });

    expect(outcome).toEqual(silent);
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
    const stdin = await readHookEvent(claudeEvent, project, join(project, filePath));

    const outcome = await runCommand(["--harness", "claude"], stdin);

    expect(outcome).toEqual(silent);
  });
});

describe("which errors are reported", () => {
  it("leaves out warnings", async () => {
    const unusedShipping = ["const unused = 1;", cleanShipping].join("\n");
    const project = await createFixtureProject({ "src/shipping.js": unusedShipping });
    const stdin = await readHookEvent(claudeEvent, project, join(project, "src/shipping.js"));

    const outcome = await runCommand(["--harness", "claude"], stdin);

    expect(outcome).toEqual(silent);
  });

  it("reports only the namespace passed with --only", async () => {
    const both = ["var rate = 4;", commentedShipping].join("\n");
    const project = await createFixtureProject({ "src/shipping.js": both });
    const stdin = await readHookEvent(claudeEvent, project, join(project, "src/shipping.js"));

    const outcome = await runCommand(["--harness", "claude", "--only", "agent-comments"], stdin);

    expect(outcome).toEqual(
      blockReason(
        "src/shipping.js:3 agent-comments/no-comments Remove this comment. If the intent is unclear, rename the identifier or extract a function.",
      ),
    );
  });

  it("reports only the rule passed with --only", async () => {
    const both = ["var rate = 4;", commentedShipping].join("\n");
    const project = await createFixtureProject({ "src/shipping.js": both });
    const stdin = await readHookEvent(claudeEvent, project, join(project, "src/shipping.js"));

    const outcome = await runCommand(["--harness", "claude", "--only", "no-var"], stdin);

    expect(outcome).toEqual(blockReason(varError));
  });

  it("reports a parse error as an eslint error, which --only leaves out", async () => {
    const project = await createFixtureProject({ "src/shipping.js": "const rate = ;\n" });
    const stdin = await readHookEvent(claudeEvent, project, join(project, "src/shipping.js"));

    const all = await runCommand(["--harness", "claude"], stdin);
    const only = await runCommand(["--harness", "claude", "--only", "no-var"], stdin);

    expect(all).toEqual(blockReason("src/shipping.js:1 eslint Parsing error: Unexpected token ;"));
    expect(only).toEqual(silent);
  });

  it("lists the first --max-messages errors, then how many more there are", async () => {
    const manyVars = ["var a = 1;", "var b = 2;", "var c = 3;", "export { a, b, c };", ""].join(
      "\n",
    );
    const project = await createFixtureProject({ "src/shipping.js": manyVars });
    const stdin = await readHookEvent(claudeEvent, project, join(project, "src/shipping.js"));

    const outcome = await runCommand(["--harness", "claude", "--max-messages", "2"], stdin);

    expect(outcome).toEqual(
      blockReason(
        [
          "src/shipping.js:1 no-var Unexpected var, use let or const instead.",
          "src/shipping.js:2 no-var Unexpected var, use let or const instead.",
          "+1 more",
        ].join("\n"),
      ),
    );
  });
});

describe("suppressions", () => {
  const suppressions = JSON.stringify({ "src/shipping.js": { "no-var": { count: 1 } } });

  it("leaves out errors recorded in eslint-suppressions.json", async () => {
    const project = await createFixtureProject({
      "src/shipping.js": varShipping,
      "eslint-suppressions.json": suppressions,
    });
    const stdin = await readHookEvent(claudeEvent, project, join(project, "src/shipping.js"));

    const outcome = await runCommand(["--harness", "claude"], stdin);

    expect(outcome).toEqual(silent);
  });

  it("reads the file passed with --suppressions-location", async () => {
    const project = await createFixtureProject({ "src/shipping.js": varShipping });
    await mkdir(join(project, "lint"));
    await writeFile(join(project, "lint/suppressions.json"), suppressions);
    const stdin = await readHookEvent(claudeEvent, project, join(project, "src/shipping.js"));

    const without = await runCommand(["--harness", "claude"], stdin);
    const withLocation = await runCommand(
      ["--harness", "claude", "--suppressions-location", "lint/suppressions.json"],
      stdin,
    );

    expect(without).toEqual(blockReason(varError));
    expect(withLocation).toEqual(silent);
  });
});

describe("hook failures", () => {
  it("exits 1 when stdin is not JSON", async () => {
    const outcome = await runCommand(["--harness", "claude"], "not json");

    expect(outcome.exitCode).toBe(1);
    expect(outcome.stdout).toBe("");
    expect(outcome.stderr).toMatch(/^eslint-agents-hook: the hook event on stdin is not JSON/);
  });

  it("exits 1 when ESLint is not installed", async () => {
    const project = await createFixtureProject({ "src/shipping.js": varShipping });
    const stdin = await readHookEvent(claudeEvent, project, join(project, "src/shipping.js"));
    const missingEslint = eslintFileLinter(async () => {
      throw Object.assign(new Error("Cannot find package 'eslint'"), {
        code: "ERR_MODULE_NOT_FOUND",
      });
    });

    const outcome = await runCommand(["--harness", "claude"], stdin, {}, missingEslint);

    expect(outcome).toEqual({
      exitCode: 1,
      stdout: "",
      stderr: `eslint-agents-hook: eslint is not installed in ${project}.\n`,
    });
  });

  it.each(["cursor", "codex", "aider"])("says --harness %s is not supported yet", async (name) => {
    const outcome = await runCommand(["--harness", name], "{}");

    expect(outcome.exitCode).toBe(1);
    expect(outcome.stdout).toBe("");
    expect(outcome.stderr).toMatch(/^eslint-agents-hook: /);
    expect(outcome.stderr).toContain(
      `--harness ${name} is not supported yet. Supported harnesses: claude, gemini.`,
    );
  });

  it("asks for a harness when none is passed", async () => {
    const outcome = await runCommand([], "{}");

    expect(outcome.exitCode).toBe(1);
    expect(outcome.stderr).toMatch(/Pass exactly one --harness\./);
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
    const stdin = await readHookEvent(claudeEvent, cwd, "shipping.js");

    const outcome = await runCommand(["--harness", "claude"], stdin, {
      CLAUDE_PROJECT_DIR: project,
    });

    expect(outcome).toEqual(blockReason(varError));
  });

  it("is the event's cwd when it is outside CLAUDE_PROJECT_DIR", async () => {
    const project = await createFixtureProject();
    const worktree = await createFixtureProject({ "src/shipping.js": varShipping });
    const stdin = await readHookEvent(claudeEvent, worktree, "src/shipping.js");

    const outcome = await runCommand(["--harness", "claude"], stdin, {
      CLAUDE_PROJECT_DIR: project,
    });

    expect(outcome).toEqual(blockReason(varError));
  });

  it("lints a file whose name starts with two dots", async () => {
    const project = await createFixtureProject({ "..shipping.js": varShipping });
    const stdin = await readHookEvent(claudeEvent, project, "..shipping.js");

    const outcome = await runCommand(["--harness", "claude"], stdin);

    expect(outcome).toEqual(
      blockReason("..shipping.js:1 no-var Unexpected var, use let or const instead."),
    );
  });

  it("matches a file reached through a symlinked project directory", async () => {
    const project = await createFixtureProject({ "src/shipping.js": varShipping });
    const linked = `${project}-link`;
    await symlink(project, linked);
    const stdin = await readHookEvent(claudeEvent, linked, join(project, "src/shipping.js"));

    try {
      const outcome = await runCommand(["--harness", "claude"], stdin, {
        CLAUDE_PROJECT_DIR: linked,
      });

      expect(outcome).toEqual(blockReason(varError));
    } finally {
      await rm(linked);
    }
  });
});

describe("--config", () => {
  const consoleShipping = ["const rate = 4;", "console.log(rate);", ""].join("\n");
  const agentConfig = [
    "export default [",
    '  { files: ["**/*.js"], rules: { "no-console": "error" } },',
    "];",
  ].join("\n");

  it("lints with the config file passed, resolved against the project directory", async () => {
    const project = await createFixtureProject({
      "src/shipping.js": consoleShipping,
      "lint/agents.config.js": agentConfig,
    });
    const stdin = await readHookEvent(claudeEvent, project, join(project, "src/shipping.js"));

    const projectConfig = await runCommand(["--harness", "claude"], stdin);
    const agentsConfig = await runCommand(
      ["--harness", "claude", "--config", "lint/agents.config.js"],
      stdin,
    );

    expect(projectConfig).toEqual(silent);
    expect(agentsConfig).toEqual(
      blockReason("src/shipping.js:2 no-console Unexpected console statement."),
    );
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

describe("the project root per file", () => {
  it("is CLAUDE_PROJECT_DIR for a file in it when the cwd is another directory", async () => {
    const project = await createFixtureProject({ "src/shipping.js": varShipping });
    const other = await createFixtureProject();
    const stdin = await readHookEvent(claudeEvent, other, join(project, "src/shipping.js"));

    const outcome = await runCommand(["--harness", "claude"], stdin, {
      CLAUDE_PROJECT_DIR: project,
    });

    expect(outcome).toEqual(blockReason(varError));
  });

  it("exits 1 with a message when the event's cwd is not a directory", async () => {
    const project = await createFixtureProject({ "src/shipping.js": varShipping });
    const notADirectory = join(project, "src/shipping.js", "below");
    const stdin = await readHookEvent(claudeEvent, notADirectory, join(project, "src/shipping.js"));

    const outcome = await runCommand(["--harness", "claude"], stdin, {
      CLAUDE_PROJECT_DIR: join(project, "src/shipping.js", "root"),
    });

    expect(outcome.exitCode).toBe(1);
    expect(outcome.stdout).toBe("");
    expect(outcome.stderr).toMatch(/^eslint-agents-hook: ENOTDIR/);
  });
});
