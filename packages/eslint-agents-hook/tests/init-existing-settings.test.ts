import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { createFixtureProject } from "./fixture-project.js";
import {
  claudeHandler,
  claudeHook,
  claudeStopHook,
  geminiHook,
  init,
  installedPackage,
  projectWithSettings,
  readSettings,
} from "./init-project.js";

describe("init with existing settings", () => {
  it("keeps existing settings and unrelated hooks", async () => {
    const formatter = { matcher: "Edit", hooks: [{ type: "command", command: "prettier" }] };
    const notifier = { hooks: [{ type: "command", command: "notify-send done" }] };
    const project = await projectWithSettings(".claude/settings.json", {
      permissions: { allow: ["Bash(pnpm test)"] },
      hooks: { PostToolUse: [formatter], Stop: [notifier] },
    });

    await init(project, ["--harness", "claude"]);

    await expect(readSettings(project, ".claude/settings.json")).resolves.toStrictEqual({
      permissions: { allow: ["Bash(pnpm test)"] },
      hooks: { PostToolUse: [formatter, claudeHook], Stop: [notifier, claudeStopHook] },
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

  const runsOtherOptions =
    ".claude/settings.json already runs eslint-agents-hook with other options. It was left unchanged.\n";

  it.each([
    ["a field the user added", { ...claudeHandler, timeout: 30 }],
    [
      "a command the user changed",
      { type: "command", command: "npx eslint-agents-hook --harness claude" },
    ],
  ])("keeps a Claude Code hook with %s and adds the Stop hook", async (_, handler) => {
    const postToolUse = [{ matcher: "Edit", hooks: [handler] }];
    const project = await projectWithSettings(".claude/settings.json", {
      hooks: { PostToolUse: postToolUse },
    });

    const outcome = await init(project, ["--harness", "claude"]);

    expect(outcome.stdout).toBe(".claude/settings.json now runs eslint-agents-hook.\n");
    await expect(readSettings(project, ".claude/settings.json")).resolves.toStrictEqual({
      hooks: { PostToolUse: postToolUse, Stop: [claudeStopHook] },
    });
  });

  it.each([
    ["other options", { type: "command", command: "npx eslint-agents-hook -h" }],
    [
      "a different project directory and no options",
      { type: "command", command: "node ./node_modules/eslint-agents-hook/dist/bin.js" },
    ],
  ])("leaves a Claude Code hook with %s untouched", async (_, handler) => {
    const settings = { hooks: { PostToolUse: [{ matcher: "Edit", hooks: [handler] }] } };
    const project = await projectWithSettings(".claude/settings.json", settings);

    const outcome = await init(project, ["--harness", "claude"]);

    expect(outcome.stdout).toBe(runsOtherOptions);
    await expect(readSettings(project, ".claude/settings.json")).resolves.toStrictEqual(settings);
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
    await expect(readSettings(project, ".gemini/settings.json")).resolves.toStrictEqual(settings);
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
    await expect(readSettings(project, ".gemini/settings.json")).resolves.toStrictEqual({
      hooks: { AfterTool: [existing, geminiHook] },
    });
  });
});
