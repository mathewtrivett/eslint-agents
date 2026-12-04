import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { parseEvent, readRepository } from "./event.js";
import { createRestGitHubClient } from "./github-client.js";
import { readInputs, type Environment } from "./inputs.js";
import { findInstalledEslint } from "./installed-eslint.js";
import { runRatchet } from "./run.js";
import { createGitSourceHistory } from "./source-history.js";
import { createEslintCli } from "./suppression-linter.js";
import { createWorkflowLogger, writeOutputs, type WorkflowFiles } from "./workflow.js";
import { createFileWorkingTree } from "./working-tree.js";

const readEventPayload = (environment: Environment): unknown => {
  const path = environment.GITHUB_EVENT_PATH;
  return path === undefined ? {} : JSON.parse(readFileSync(path, "utf8"));
};

async function main(environment: Environment, workspace: string): Promise<boolean> {
  const logger = createWorkflowLogger((line) => process.stdout.write(`${line}\n`));
  const files: WorkflowFiles = {
    outputPath: environment.GITHUB_OUTPUT,
    summaryPath: environment.GITHUB_STEP_SUMMARY,
  };
  try {
    const inputs = readInputs(environment);
    const cwd = resolve(workspace, inputs.workingDirectory);
    const eslint = findInstalledEslint(cwd);
    const outcome = await runRatchet({
      inputs,
      event: parseEvent(
        environment.GITHUB_EVENT_NAME ?? "",
        readEventPayload(environment),
        environment,
      ),
      github: createRestGitHubClient({
        repository: readRepository(environment),
        token: inputs.githubToken,
      }),
      history: createGitSourceHistory(cwd),
      workingTree: createFileWorkingTree(cwd),
      suppressionLinter: createEslintCli(eslint, cwd),
      logger,
      files,
    });
    writeOutputs(files, { remaining: outcome.remaining, diff: JSON.stringify(outcome.diff) });
    return !outcome.failed;
  } catch (error) {
    logger.error(error instanceof Error ? error.message : String(error));
    return false;
  }
}

const succeeded = await main(process.env, process.env.GITHUB_WORKSPACE ?? process.cwd());
process.exitCode = succeeded ? 0 : 1;
