import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { main } from "../src/cli.js";
import { createEslintFileLinter } from "../src/lint/eslint-file-linter.js";
import { createFixtureProject } from "./fixture-project.js";

const claudeHook = {
  matcher: "Edit|Write",
  hooks: [
    {
      type: "command",
      command: "node",
      args: [
        "${CLAUDE_PROJECT_DIR}/node_modules/agent-comments-hook/dist/bin.js",
        "--harness",
        "claude",
      ],
    },
  ],
};

const geminiHook = {
  matcher: "write_file|replace",
  hooks: [
    {
      name: "agent-comments-hook",
      type: "command",
      command:
        'node "$GEMINI_PROJECT_DIR/node_modules/agent-comments-hook/dist/bin.js" --harness gemini',
    },
  ],
};

async function init(project: string, argv: readonly string[]) {
  const outcome = await main(["init", ...argv], {
    cwd: project,
    readStdin: async () => "",
    createLinter: createEslintFileLinter,
  });
  return outcome;
}

async function readSettings(project: string, path: string): Promise<unknown> {
  const text = await readFile(join(project, path), "utf8");
  return JSON.parse(text);
}

describe("init", () => {
  it("creates .claude/settings.json with a PostToolUse hook", async () => {
    const project = await createFixtureProject();

    const outcome = await init(project, ["--harness", "claude"]);

    expect(outcome).toEqual({
      exitCode: 0,
      stdout: ".claude/settings.json now runs agent-comments-hook.\n",
      stderr: "",
    });
    await expect(readSettings(project, ".claude/settings.json")).resolves.toEqual({
      hooks: { PostToolUse: [claudeHook] },
    });
  });

  it("fills an empty .gemini/settings.json with an AfterTool hook", async () => {
    const project = await createFixtureProject({ ".gemini/settings.json": "" });

    const outcome = await init(project, ["--harness", "gemini"]);

    expect(outcome.exitCode).toBe(0);
    await expect(readSettings(project, ".gemini/settings.json")).resolves.toEqual({
      hooks: { AfterTool: [geminiHook] },
    });
  });

  it("installs every supported harness when none is passed", async () => {
    const project = await createFixtureProject();

    const outcome = await init(project, []);

    expect(outcome.exitCode).toBe(0);
    expect(existsSync(join(project, ".claude/settings.json"))).toBe(true);
    expect(existsSync(join(project, ".gemini/settings.json"))).toBe(true);
  });

  it("keeps existing settings and unrelated hooks", async () => {
    const formatter = { matcher: "Edit", hooks: [{ type: "command", command: "prettier" }] };
    const notifier = { hooks: [{ type: "command", command: "notify-send done" }] };
    const existing = {
      permissions: { allow: ["Bash(pnpm test)"] },
      hooks: { PostToolUse: [formatter], Stop: [notifier] },
    };
    const project = await createFixtureProject({
      ".claude/settings.json": JSON.stringify(existing),
    });

    await init(project, ["--harness", "claude"]);

    await expect(readSettings(project, ".claude/settings.json")).resolves.toEqual({
      permissions: { allow: ["Bash(pnpm test)"] },
      hooks: { PostToolUse: [formatter, claudeHook], Stop: [notifier] },
    });
  });

  it("changes nothing when it runs a second time", async () => {
    const project = await createFixtureProject();
    await init(project, ["--harness", "claude", "--harness", "gemini"]);
    const claudeText = await readFile(join(project, ".claude/settings.json"), "utf8");
    const geminiText = await readFile(join(project, ".gemini/settings.json"), "utf8");

    const outcome = await init(project, ["--harness", "claude", "--harness", "gemini"]);

    expect(outcome.stdout).toBe(
      [
        ".claude/settings.json already runs agent-comments-hook.",
        ".gemini/settings.json already runs agent-comments-hook.",
        "",
      ].join("\n"),
    );
    await expect(readFile(join(project, ".claude/settings.json"), "utf8")).resolves.toBe(
      claudeText,
    );
    await expect(readFile(join(project, ".gemini/settings.json"), "utf8")).resolves.toBe(
      geminiText,
    );
  });

  it("prints the resulting JSON and writes nothing with --dry-run", async () => {
    const project = await createFixtureProject();

    const outcome = await init(project, ["--harness", "claude", "--dry-run"]);

    const expected = JSON.stringify({ hooks: { PostToolUse: [claudeHook] } }, null, 2);
    expect(outcome).toEqual({
      exitCode: 0,
      stdout: `.claude/settings.json\n${expected}\n\n`,
      stderr: "",
    });
    expect(existsSync(join(project, ".claude"))).toBe(false);
  });

  it("leaves a file it cannot read as JSON untouched", async () => {
    const project = await createFixtureProject({ ".claude/settings.json": "{ not json" });

    const outcome = await init(project, ["--harness", "claude"]);

    expect(outcome.exitCode).toBe(1);
    expect(outcome.stderr).toMatch(/^\.claude\/settings\.json: /);
    await expect(readFile(join(project, ".claude/settings.json"), "utf8")).resolves.toBe(
      "{ not json",
    );
  });

  it("says Cursor is not supported yet", async () => {
    const project = await createFixtureProject();

    const outcome = await init(project, ["--harness", "cursor"]);

    expect(outcome.exitCode).toBe(1);
    expect(outcome.stderr).toMatch(/--harness cursor is not supported yet/);
  });
});
