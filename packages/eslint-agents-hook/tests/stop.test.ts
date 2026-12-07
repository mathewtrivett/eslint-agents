import { execFileSync } from "node:child_process";
import { readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import { changedPaths } from "../src/changed-files.js";
import { stopNotice } from "../src/harnesses/hook-output.js";
import { createFixtureProject } from "./fixture-project.js";
import {
  blockReason,
  cleanShipping,
  runCommand,
  silent,
  varError,
  varShipping,
} from "./hook-runner.js";

const fixturesDirectory = join(fileURLToPath(new URL(".", import.meta.url)), "fixtures");

const hermeticConfig = [
  "-c",
  "user.name=test",
  "-c",
  "user.email=test@example.invalid",
  "-c",
  "commit.gpgsign=false",
];

const git = (project: string, ...args: readonly string[]) =>
  execFileSync("git", [...hermeticConfig, ...args], {
    cwd: project,
    stdio: "ignore",
  });

async function committedProject(files: Readonly<Record<string, string>>): Promise<string> {
  const project = await createFixtureProject(files);
  git(project, "init", "-q");
  git(project, "add", "-A");
  git(project, "commit", "-qm", "baseline");
  return project;
}

async function stopEvent(name: string, cwd: string, stopHookActive = false): Promise<string> {
  const recorded: unknown = JSON.parse(await readFile(join(fixturesDirectory, name), "utf8"));
  return JSON.stringify({ ...(recorded as object), cwd, stop_hook_active: stopHookActive });
}

const claudeStop = (cwd: string, stopHookActive?: boolean) =>
  stopEvent("claude-code-stop.json", cwd, stopHookActive);

const atStop = (feedback: string) => blockReason(`${stopNotice}\n${feedback}`);

describe("Claude Code Stop", () => {
  it("blocks with the errors in a file changed outside the edit tools", async () => {
    const project = await committedProject({ "src/shipping.js": cleanShipping });
    await writeFile(join(project, "src/shipping.js"), varShipping);

    const outcome = await runCommand(["--harness", "claude"], await claudeStop(project));

    expect(outcome).toStrictEqual(atStop(varError));
  });

  it("lints new files git does not track yet", async () => {
    const project = await committedProject({});
    await writeFile(join(project, "src-shipping.js"), varShipping);

    const outcome = await runCommand(["--harness", "claude"], await claudeStop(project));

    expect(outcome).toStrictEqual(
      atStop("src-shipping.js:1 no-var Unexpected var, use let or const instead."),
    );
  });

  it("leaves errors in files the agent did not change", async () => {
    const project = await committedProject({ "src/shipping.js": varShipping });

    const outcome = await runCommand(["--harness", "claude"], await claudeStop(project));

    expect(outcome).toStrictEqual(silent);
  });

  it("lets the agent stop when a Stop hook already sent it back", async () => {
    const project = await committedProject({ "src/shipping.js": cleanShipping });
    await writeFile(join(project, "src/shipping.js"), varShipping);

    const outcome = await runCommand(["--harness", "claude"], await claudeStop(project, true));

    expect(outcome).toStrictEqual(silent);
  });

  it("skips deleted files and files ESLint ignores", async () => {
    const project = await committedProject({
      "src/shipping.js": cleanShipping,
      "generated/rates.js": cleanShipping,
    });
    await rm(join(project, "src/shipping.js"));
    await writeFile(join(project, "generated/rates.js"), varShipping);

    const outcome = await runCommand(["--harness", "claude"], await claudeStop(project));

    expect(outcome).toStrictEqual(silent);
  });

  it("does nothing outside a git repository", async () => {
    const project = await createFixtureProject({ "src/shipping.js": varShipping });

    const outcome = await runCommand(["--harness", "claude"], await claudeStop(project));

    expect(outcome).toStrictEqual(silent);
  });

  it("lints only the changed files inside the project directory", async () => {
    const root = await committedProject({
      "apps/web/src/shipping.js": cleanShipping,
      "apps/api/src/shipping.js": cleanShipping,
    });
    const web = join(root, "apps/web");
    await writeFile(join(web, "src/shipping.js"), varShipping);
    await writeFile(join(root, "apps/api/src/shipping.js"), varShipping);

    const outcome = await runCommand(["--harness", "claude"], await claudeStop(web), {
      CLAUDE_PROJECT_DIR: web,
    });

    expect(outcome).toStrictEqual(atStop(varError));
  });
});

describe("Codex Stop", () => {
  it("blocks with the errors in the changed files", async () => {
    const project = await committedProject({ "src/shipping.js": cleanShipping });
    await writeFile(join(project, "src/shipping.js"), varShipping);

    const outcome = await runCommand(
      ["--harness", "codex"],
      await stopEvent("codex-stop.json", project),
    );

    expect(outcome).toStrictEqual(atStop(varError));
  });
});

describe("changedPaths", () => {
  it("reads modified, added and untracked paths, and the new path of a rename", () => {
    const porcelain = [
      " M src/a.js",
      "A  src/b.js",
      "?? src/c.js",
      "R  src/new.js",
      "src/old.js",
      " D src/gone.js",
      "",
    ].join("\0");

    expect(changedPaths(porcelain)).toStrictEqual([
      "src/a.js",
      "src/b.js",
      "src/c.js",
      "src/new.js",
    ]);
  });
});
