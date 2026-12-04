import { readFileSync } from "node:fs";
import { parseEvent, readRepository } from "./event.js";
import { createRestGitHubClient } from "./github-client.js";
import { readInputs, type Environment } from "./inputs.js";
import { runRatchet } from "./run.js";
import { createWorkflowLogger, writeOutputs, type WorkflowFiles } from "./workflow.js";

const readEventPayload = (environment: Environment): unknown => {
  const path = environment.GITHUB_EVENT_PATH;
  return path === undefined ? {} : JSON.parse(readFileSync(path, "utf8"));
};

async function main(environment: Environment): Promise<boolean> {
  const logger = createWorkflowLogger((line) => process.stdout.write(`${line}\n`));
  const files: WorkflowFiles = {
    outputPath: environment.GITHUB_OUTPUT,
    summaryPath: environment.GITHUB_STEP_SUMMARY,
  };
  try {
    const inputs = readInputs(environment);
    const outcome = await runRatchet({
      cwd: process.cwd(),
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
      logger,
      files,
    });
    writeOutputs(files, { remaining: outcome.remaining, tokens: outcome.tokens });
    return !outcome.failed;
  } catch (error) {
    logger.error(error instanceof Error ? error.message : String(error));
    return false;
  }
}

const succeeded = await main(process.env);
process.exitCode = succeeded ? 0 : 1;
