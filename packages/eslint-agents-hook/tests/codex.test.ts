import { mkdir, readFile } from "node:fs/promises";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { createFixtureProject } from "./fixture-project.js";
import { cleanShipping, runCommand, silent, varError, varShipping } from "./hook-runner.js";
import { init, installedPackage, readSettings } from "./init-project.js";

const appliedNotice = "The patch was applied. ESLint reports these errors in the files it changed:";

async function codexEvent(cwd: string, patch: string): Promise<string> {
  const text = await readFile(
    join(import.meta.dirname, "fixtures/codex-post-tool-use.json"),
    "utf8",
  );
  const event = JSON.parse(text);
  return JSON.stringify({ ...event, cwd, tool_input: { command: patch } });
}

const patchOf = (...lines: readonly string[]) =>
  ["*** Begin Patch", ...lines, "*** End Patch"].join("\n");

const block = (feedback: string) => ({
  exitCode: 0,
  stdout: JSON.stringify({ decision: "block", reason: `${appliedNotice}\n${feedback}` }),
  stderr: "",
});

const codexHandler = (binPath: string) => ({
  type: "command",
  command: `node "$(git rev-parse --show-toplevel)/${binPath}" --harness codex`,
});

describe("Codex PostToolUse", () => {
  it("blocks with the errors in every file the patch added or updated", async () => {
    const project = await createFixtureProject({
      "src/shipping.js": varShipping,
      "src/rates.js": "var base = 2;\nexport const rate = base;\n",
    });
    const patch = patchOf(
      "*** Update File: src/shipping.js",
      "@@",
      "+var rate = 4;",
      "*** Add File: src/rates.js",
      "+var base = 2;",
    );

    const outcome = await runCommand(["--harness", "codex"], await codexEvent(project, patch));

    expect(outcome).toEqual(
      block(
        [varError, "src/rates.js:1 no-var Unexpected var, use let or const instead."].join("\n"),
      ),
    );
  });

  it("exits 0 with no output when the patched files have no errors", async () => {
    const project = await createFixtureProject({ "src/shipping.js": cleanShipping });
    const patch = patchOf("*** Update File: src/shipping.js", "@@", "+const rate = 4;");

    const outcome = await runCommand(["--harness", "codex"], await codexEvent(project, patch));

    expect(outcome).toEqual(silent);
  });

  it("exits 0 with no output when the patch only deletes files", async () => {
    const project = await createFixtureProject();
    const patch = patchOf("*** Delete File: src/shipping.js");

    const outcome = await runCommand(["--harness", "codex"], await codexEvent(project, patch));

    expect(outcome).toEqual(silent);
  });

  it("skips a patched file outside the session's directory", async () => {
    const project = await createFixtureProject({ "lib/shipping.js": varShipping });
    const cwd = join(project, "app");
    await mkdir(cwd);
    const patch = patchOf("*** Update File: ../lib/shipping.js", "@@", "+var rate = 4;");

    const outcome = await runCommand(["--harness", "codex"], await codexEvent(cwd, patch));

    expect(outcome).toEqual(silent);
  });
});

describe("init --harness codex", () => {
  it("creates .codex/hooks.json with a PostToolUse hook on apply_patch", async () => {
    const project = await createFixtureProject({ ...installedPackage, ".git/HEAD": "" });

    const outcome = await init(project, ["--harness", "codex"]);

    expect(outcome).toEqual({
      exitCode: 0,
      stdout: ".codex/hooks.json now runs eslint-agents-hook.\n",
      stderr: "",
    });
    await expect(readSettings(project, ".codex/hooks.json")).resolves.toEqual({
      hooks: {
        PostToolUse: [
          {
            matcher: "apply_patch",
            hooks: [codexHandler("node_modules/eslint-agents-hook/dist/bin.js")],
          },
        ],
      },
    });
  });

  it("points at the package from the git root when the project is a workspace package", async () => {
    const root = await createFixtureProject({
      ...installedPackage,
      ".git/HEAD": "",
      "apps/web/index.js": "",
    });
    const projectDir = join(root, "apps/web");

    await init(projectDir, ["--harness", "codex", "--only", "no-var"]);

    await expect(readSettings(projectDir, ".codex/hooks.json")).resolves.toEqual({
      hooks: {
        PostToolUse: [
          {
            matcher: "apply_patch",
            hooks: [
              {
                type: "command",
                command:
                  'node "$(git rev-parse --show-toplevel)/node_modules/eslint-agents-hook/dist/bin.js" --harness codex --only no-var',
              },
            ],
          },
        ],
      },
    });
  });

  it("leaves the hook unchanged on a second run", async () => {
    const project = await createFixtureProject({ ...installedPackage, ".git/HEAD": "" });
    await init(project, ["--harness", "codex"]);
    const text = await readFile(join(project, ".codex/hooks.json"), "utf8");

    const outcome = await init(project, ["--harness", "codex"]);

    expect(outcome.stdout).toBe(".codex/hooks.json already runs eslint-agents-hook.\n");
    await expect(readFile(join(project, ".codex/hooks.json"), "utf8")).resolves.toBe(text);
  });
});
