import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { createFixtureProject, readHookEvent } from "./fixture-project.js";
import {
  blockReason,
  claudeEvent,
  cleanShipping,
  commentedShipping,
  runCommand,
  silent,
  varError,
  varShipping,
} from "./hook-runner.js";

describe("which errors are reported", () => {
  it("leaves out warnings", async () => {
    const unusedShipping = ["const unused = 1;", cleanShipping].join("\n");
    const project = await createFixtureProject({ "src/shipping.js": unusedShipping });
    const stdin = await readHookEvent(claudeEvent, project, {
      file_path: join(project, "src/shipping.js"),
    });

    const outcome = await runCommand(["--harness", "claude"], stdin);

    expect(outcome).toStrictEqual(silent);
  });

  it("reports only the namespace passed with --only", async () => {
    const both = ["var rate = 4;", commentedShipping].join("\n");
    const project = await createFixtureProject({ "src/shipping.js": both });
    const stdin = await readHookEvent(claudeEvent, project, {
      file_path: join(project, "src/shipping.js"),
    });

    const outcome = await runCommand(["--harness", "claude", "--only", "agent-comments"], stdin);

    expect(outcome).toStrictEqual(
      blockReason(
        "src/shipping.js:3 agent-comments/no-comments Remove this comment. If the intent is unclear, rename the identifier or extract a function.",
      ),
    );
  });

  it("reports only the rule passed with --only", async () => {
    const both = ["var rate = 4;", commentedShipping].join("\n");
    const project = await createFixtureProject({ "src/shipping.js": both });
    const stdin = await readHookEvent(claudeEvent, project, {
      file_path: join(project, "src/shipping.js"),
    });

    const outcome = await runCommand(["--harness", "claude", "--only", "no-var"], stdin);

    expect(outcome).toStrictEqual(blockReason(varError));
  });

  it("reports a parse error as an eslint error, which --only leaves out", async () => {
    const project = await createFixtureProject({ "src/shipping.js": "const rate = ;\n" });
    const stdin = await readHookEvent(claudeEvent, project, {
      file_path: join(project, "src/shipping.js"),
    });

    const all = await runCommand(["--harness", "claude"], stdin);
    const only = await runCommand(["--harness", "claude", "--only", "no-var"], stdin);

    expect(all).toStrictEqual(
      blockReason("src/shipping.js:1 eslint Parsing error: Unexpected token ;"),
    );
    expect(only).toStrictEqual(silent);
  });

  it("lists the first --max-messages errors, then how many more there are", async () => {
    const manyVars = ["var a = 1;", "var b = 2;", "var c = 3;", "export { a, b, c };", ""].join(
      "\n",
    );
    const project = await createFixtureProject({ "src/shipping.js": manyVars });
    const stdin = await readHookEvent(claudeEvent, project, {
      file_path: join(project, "src/shipping.js"),
    });

    const outcome = await runCommand(["--harness", "claude", "--max-messages", "2"], stdin);

    expect(outcome).toStrictEqual(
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
    const stdin = await readHookEvent(claudeEvent, project, {
      file_path: join(project, "src/shipping.js"),
    });

    const outcome = await runCommand(["--harness", "claude"], stdin);

    expect(outcome).toStrictEqual(silent);
  });

  it("reads the file passed with --suppressions-location", async () => {
    const project = await createFixtureProject({ "src/shipping.js": varShipping });
    await mkdir(join(project, "lint"));
    await writeFile(join(project, "lint/suppressions.json"), suppressions);
    const stdin = await readHookEvent(claudeEvent, project, {
      file_path: join(project, "src/shipping.js"),
    });

    const without = await runCommand(["--harness", "claude"], stdin);
    const withLocation = await runCommand(
      ["--harness", "claude", "--suppressions-location", "lint/suppressions.json"],
      stdin,
    );

    expect(without).toStrictEqual(blockReason(varError));
    expect(withLocation).toStrictEqual(silent);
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
    const stdin = await readHookEvent(claudeEvent, project, {
      file_path: join(project, "src/shipping.js"),
    });

    const projectConfig = await runCommand(["--harness", "claude"], stdin);
    const agentsConfig = await runCommand(
      ["--harness", "claude", "--config", "lint/agents.config.js"],
      stdin,
    );

    expect(projectConfig).toStrictEqual(silent);
    expect(agentsConfig).toStrictEqual(
      blockReason("src/shipping.js:2 no-console Unexpected console statement."),
    );
  });
});
