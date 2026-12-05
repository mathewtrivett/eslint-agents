import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { main } from "../src/cli.js";
import { createEslintFileLinter } from "../src/lint/eslint-file-linter.js";
import { createFixtureProject } from "./fixture-project.js";

const installedPackage = {
  "node_modules/eslint-agents-hook/package.json": JSON.stringify({
    name: "eslint-agents-hook",
    bin: { "eslint-agents-hook": "./dist/bin.js" },
  }),
};

const claudeHandler = {
  type: "command",
  command: "node",
  args: [
    "${CLAUDE_PROJECT_DIR}/node_modules/eslint-agents-hook/dist/bin.js",
    "--harness",
    "claude",
  ],
};

const claudeHook = { matcher: "Edit|Write", hooks: [claudeHandler] };

const geminiHook = {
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

async function init(projectDir: string, argv: readonly string[]) {
  const outcome = await main(["init", ...argv], {
    cwd: projectDir,
    env: {},
    readStdin: async () => "",
    createLinter: createEslintFileLinter,
  });
  return outcome;
}

async function readSettings(project: string, path: string): Promise<unknown> {
  const text = await readFile(join(project, path), "utf8");
  return JSON.parse(text);
}

async function projectWithSettings(path: string, settings: unknown): Promise<string> {
  const project = await createFixtureProject({
    ...installedPackage,
    [path]: JSON.stringify(settings),
  });
  return project;
}

describe("init", () => {
  it("creates .claude/settings.json with a PostToolUse hook", async () => {
    const project = await createFixtureProject(installedPackage);

    const outcome = await init(project, ["--harness", "claude"]);

    expect(outcome).toEqual({
      exitCode: 0,
      stdout: ".claude/settings.json now runs eslint-agents-hook.\n",
      stderr: "",
    });
    await expect(readSettings(project, ".claude/settings.json")).resolves.toEqual({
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
    await expect(readSettings(project, ".gemini/settings.json")).resolves.toEqual({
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

    await expect(readSettings(projectDir, ".claude/settings.json")).resolves.toEqual({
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

  it("keeps existing settings and unrelated hooks", async () => {
    const formatter = { matcher: "Edit", hooks: [{ type: "command", command: "prettier" }] };
    const notifier = { hooks: [{ type: "command", command: "notify-send done" }] };
    const project = await projectWithSettings(".claude/settings.json", {
      permissions: { allow: ["Bash(pnpm test)"] },
      hooks: { PostToolUse: [formatter], Stop: [notifier] },
    });

    await init(project, ["--harness", "claude"]);

    await expect(readSettings(project, ".claude/settings.json")).resolves.toEqual({
      permissions: { allow: ["Bash(pnpm test)"] },
      hooks: { PostToolUse: [formatter, claudeHook], Stop: [notifier] },
    });
  });

  it("changes nothing when it runs a second time", async () => {
    const project = await createFixtureProject(installedPackage);
    await init(project, ["--harness", "claude", "--harness", "gemini"]);
    const claudeText = await readFile(join(project, ".claude/settings.json"), "utf8");
    const geminiText = await readFile(join(project, ".gemini/settings.json"), "utf8");

    const outcome = await init(project, ["--harness", "claude", "--harness", "gemini"]);

    expect(outcome.stdout).toBe(
      [
        ".claude/settings.json already runs eslint-agents-hook.",
        ".gemini/settings.json already runs eslint-agents-hook.",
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

  const alreadyRuns = ".claude/settings.json already runs eslint-agents-hook.\n";
  const runsOtherOptions =
    ".claude/settings.json already runs eslint-agents-hook with other options. It was left unchanged.\n";

  it.each([
    ["a field the user added", { ...claudeHandler, timeout: 30 }, alreadyRuns],
    [
      "a command the user changed",
      { type: "command", command: "npx eslint-agents-hook --harness claude" },
      alreadyRuns,
    ],
    ["other options", { type: "command", command: "npx eslint-agents-hook -h" }, runsOtherOptions],
    [
      "a different project directory and no options",
      { type: "command", command: "node ./node_modules/eslint-agents-hook/dist/bin.js" },
      runsOtherOptions,
    ],
  ])("leaves a Claude Code hook with %s untouched", async (_, handler, stdout) => {
    const settings = { hooks: { PostToolUse: [{ matcher: "Edit", hooks: [handler] }] } };
    const project = await projectWithSettings(".claude/settings.json", settings);

    const outcome = await init(project, ["--harness", "claude"]);

    expect(outcome.stdout).toBe(stdout);
    await expect(readSettings(project, ".claude/settings.json")).resolves.toEqual(settings);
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

    await expect(readSettings(project, ".claude/settings.json")).resolves.toEqual({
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
    await expect(readSettings(project, ".gemini/settings.json")).resolves.toEqual({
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

  it("changes nothing when it runs a second time with the same options", async () => {
    const project = await createFixtureProject(installedPackage);
    const argv = ["--harness", "gemini", "--only", "no-var"];
    await init(project, argv);
    const text = await readFile(join(project, ".gemini/settings.json"), "utf8");

    const outcome = await init(project, argv);

    expect(outcome.stdout).toBe(".gemini/settings.json already runs eslint-agents-hook.\n");
    await expect(readFile(join(project, ".gemini/settings.json"), "utf8")).resolves.toBe(text);
  });

  it("leaves the hook unchanged and says so when the options differ", async () => {
    const project = await createFixtureProject(installedPackage);
    await init(project, ["--harness", "claude"]);
    const text = await readFile(join(project, ".claude/settings.json"), "utf8");

    const outcome = await init(project, ["--harness", "claude", "--config", "agents.config.js"]);

    expect(outcome.stdout).toBe(runsOtherOptions);
    await expect(readFile(join(project, ".claude/settings.json"), "utf8")).resolves.toBe(text);
  });

  it("installs each harness once when --harness repeats", async () => {
    const project = await createFixtureProject(installedPackage);

    const outcome = await init(project, ["--harness", "claude", "--harness", "claude"]);

    expect(outcome.stdout).toBe(".claude/settings.json now runs eslint-agents-hook.\n");
    await expect(readSettings(project, ".claude/settings.json")).resolves.toEqual({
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

  it.each([
    ["a field the user added", { ...geminiHook.hooks[0], timeout: 5000 }],
    [
      "a command the user changed",
      { type: "command", command: "npx eslint-agents-hook --harness gemini" },
    ],
  ])("leaves a Gemini CLI hook with %s untouched", async (_, handler) => {
    const settings = { hooks: { AfterTool: [{ matcher: "replace", hooks: [handler] }] } };
    const project = await projectWithSettings(".gemini/settings.json", settings);

    const outcome = await init(project, ["--harness", "gemini"]);

    expect(outcome.stdout).toBe(".gemini/settings.json already runs eslint-agents-hook.\n");
    await expect(readSettings(project, ".gemini/settings.json")).resolves.toEqual(settings);
  });

  it.each([
    ["a name alone", { name: "eslint-agents-hook", type: "command", command: "lint.sh" }],
    [
      "a command that only contains the name",
      { type: "command", command: "my-eslint-agents-hook.sh" },
    ],
  ])("adds the hook next to a Gemini CLI hook with %s", async (_, handler) => {
    const existing = { matcher: "replace", hooks: [handler] };
    const project = await projectWithSettings(".gemini/settings.json", {
      hooks: { AfterTool: [existing] },
    });

    const outcome = await init(project, ["--harness", "gemini"]);

    expect(outcome.stdout).toBe(".gemini/settings.json now runs eslint-agents-hook.\n");
    await expect(readSettings(project, ".gemini/settings.json")).resolves.toEqual({
      hooks: { AfterTool: [existing, geminiHook] },
    });
  });

  it("prints the resulting JSON and writes nothing with --dry-run", async () => {
    const project = await createFixtureProject(installedPackage);

    const outcome = await init(project, ["--harness", "claude", "--dry-run"]);

    const expected = JSON.stringify({ hooks: { PostToolUse: [claudeHook] } }, null, 2);
    expect(outcome).toEqual({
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
