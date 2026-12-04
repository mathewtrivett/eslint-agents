import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { EVENT_KINDS, type ActionEvent } from "../src/event.js";
import { MODES, type Inputs, type Mode } from "../src/inputs.js";
import { REPORT_MARKER } from "../src/report.js";
import { runRatchet } from "../src/run.js";
import { SCOPES } from "../src/suppressions.js";
import type { Logger } from "../src/workflow.js";
import { createFixtureRepository, type FixtureRepository } from "./fixture-repository.js";
import { createInMemoryGitHub, type InMemoryGitHub } from "./in-memory-github-client.js";

const SOURCE_WITH_TWO_COMMENTS = `// the first value
const a = 1;
// the second value is one more
export const b = a + 1;
`;

const SOURCE_WITH_ONE_COMMENT = `// the first value
const a = 1;
export const b = a + 1;
`;

const SOURCE_WITH_THREE_COMMENTS = `// the first value
const a = 1;
// the second value is one more
export const b = a + 1;
// the third value
export const c = 3;
`;

const REMOVED_COMMENT = "// the second value is one more";

interface RecordingLogger extends Logger {
  lines: { level: string; message: string }[];
}

function createRecordingLogger(): RecordingLogger {
  const lines: { level: string; message: string }[] = [];
  return {
    lines,
    info: (message) => lines.push({ level: "info", message }),
    warning: (message) => lines.push({ level: "warning", message }),
    error: (message) => lines.push({ level: "error", message }),
  };
}

const inputs = (overrides: Partial<Inputs> = {}): Inputs => ({
  scope: SCOPES.agentComments,
  suppressionsLocation: "eslint-suppressions.json",
  mode: MODES.fail,
  comment: true,
  autoPrune: false,
  pruneBranch: "eslint-ratchet/prune-suppressions",
  githubToken: "unused",
  ...overrides,
});

let fixture: FixtureRepository;
let workflowDirectory: string;
let baseSha: string;

beforeEach(() => {
  fixture = createFixtureRepository();
  workflowDirectory = mkdtempSync(join(tmpdir(), "eslint-ratchet-workflow-"));
  writeFileSync(join(workflowDirectory, "summary.md"), "");
  fixture.write("src/values.js", SOURCE_WITH_TWO_COMMENTS);
  expect(fixture.eslint("--suppress-all", ".")).toBe(0);
  baseSha = fixture.commit("Base");
});

afterEach(() => {
  fixture.remove();
  rmSync(workflowDirectory, { recursive: true, force: true });
});

const summary = (): string => readFileSync(join(workflowDirectory, "summary.md"), "utf8");

async function runOnPullRequest(
  options: { mode?: Mode; github?: InMemoryGitHub; comment?: boolean } = {},
) {
  const github = options.github ?? createInMemoryGitHub();
  const logger = createRecordingLogger();
  const event: ActionEvent = { kind: EVENT_KINDS.pullRequest, number: 7, baseSha };
  const outcome = await runRatchet({
    cwd: fixture.directory,
    inputs: inputs({ mode: options.mode ?? MODES.fail, comment: options.comment ?? true }),
    event,
    github: github.client,
    logger,
    files: { outputPath: undefined, summaryPath: join(workflowDirectory, "summary.md") },
  });
  return { outcome, github, logger };
}

const errors = (logger: RecordingLogger): string[] =>
  logger.lines.filter((line) => line.level === "error").map((line) => line.message);

const warnings = (logger: RecordingLogger): string[] =>
  logger.lines.filter((line) => line.level === "warning").map((line) => line.message);

describe("runRatchet on a pull request", () => {
  it("fails when a suppression count increases", async () => {
    fixture.write("src/values.js", SOURCE_WITH_THREE_COMMENTS);
    expect(fixture.eslint("--suppress-all", ".")).toBe(0);
    fixture.commit("Suppress a new comment");

    const { outcome, github, logger } = await runOnPullRequest();

    expect(outcome.failed).toBe(true);
    expect(errors(logger)).toEqual([
      expect.stringContaining(
        "src/values.js: agent-comments/no-comments suppressions went from 2 to 3",
      ),
    ]);
    expect(github.comments[0]?.body).toContain("| `agent-comments/no-comments` | 2 | 3 | +1 |");
    expect(github.comments[0]?.body).toContain("More suppressions");
  });

  it("fails when suppressions could be pruned in fail mode", async () => {
    fixture.write("src/values.js", SOURCE_WITH_ONE_COMMENT);
    fixture.commit("Remove a comment");

    const { outcome, logger } = await runOnPullRequest({ mode: MODES.fail });

    expect(outcome.failed).toBe(true);
    expect(errors(logger)).toEqual([
      expect.stringContaining("Suppressions in eslint-suppressions.json that no longer occur: 1."),
    ]);
  });

  it("warns when suppressions could be pruned in warn mode", async () => {
    fixture.write("src/values.js", SOURCE_WITH_ONE_COMMENT);
    fixture.commit("Remove a comment");

    const { outcome, logger, github } = await runOnPullRequest({ mode: MODES.warn });

    expect(outcome.failed).toBe(false);
    expect(errors(logger)).toEqual([]);
    expect(warnings(logger)).toEqual([expect.stringContaining("no longer occur")]);
    expect(github.comments[0]?.body).toContain("This is a warning.");
  });

  it("passes and reports the delta when suppressions are pruned", async () => {
    fixture.write("src/values.js", SOURCE_WITH_ONE_COMMENT);
    expect(fixture.eslint("--prune-suppressions", ".")).toBe(0);
    fixture.commit("Remove a comment and prune");

    const { outcome, github, logger } = await runOnPullRequest();

    expect(errors(logger)).toEqual([]);
    expect(outcome).toEqual({
      failed: false,
      remaining: 1,
      tokens: Math.round(REMOVED_COMMENT.length / 4),
    });
    const body = github.comments[0]?.body ?? "";
    expect(body.startsWith(REPORT_MARKER)).toBe(true);
    expect(body).toContain("| `agent-comments/no-comments` | 2 | 1 | -1 |");
    expect(body).toContain("Remaining: 1 suppressed violation.");
    expect(body).toContain(`${REMOVED_COMMENT.length} characters / 4`);
    expect(body).not.toContain("### Problems");
  });

  it("fails on a new violation that is not suppressed", async () => {
    fixture.write("src/log.js", 'import { b } from "./values.js";\n\nconsole.log(b);\n');
    fixture.commit("Log a value");

    const { outcome, logger } = await runOnPullRequest();

    expect(outcome.failed).toBe(true);
    expect(errors(logger)).toEqual([expect.stringContaining("violations that are not suppressed")]);
    expect(logger.lines.some((line) => line.message.includes("no-console"))).toBe(true);
  });

  it("updates its comment in place on the next run", async () => {
    const github = createInMemoryGitHub();
    github.comments.push({ id: 99, body: "An unrelated comment" });

    await runOnPullRequest({ github });
    await runOnPullRequest({ github });

    expect(github.comments).toHaveLength(2);
    expect(github.comments.filter((comment) => comment.body.includes(REPORT_MARKER))).toHaveLength(
      1,
    );
  });

  it("writes the report to the job summary when the token cannot write", async () => {
    const github = createInMemoryGitHub({ writeStatus: 403 });

    const { outcome, logger } = await runOnPullRequest({ github });

    expect(outcome.failed).toBe(false);
    expect(errors(logger)).toEqual([]);
    expect(summary()).toContain(REPORT_MARKER);
  });

  it("writes the report to the job summary when comments are off", async () => {
    const { github } = await runOnPullRequest({ comment: false });

    expect(github.comments).toEqual([]);
    expect(summary()).toContain("No suppression counts changed.");
  });
});

describe("runRatchet on a push to the default branch", () => {
  const push = (sha: string): ActionEvent => ({
    kind: EVENT_KINDS.push,
    ref: "refs/heads/main",
    sha,
    defaultBranch: "main",
  });

  it("opens a pull request with the pruned file when auto-prune is on", async () => {
    fixture.write("src/values.js", SOURCE_WITH_ONE_COMMENT);
    const headSha = fixture.commit("Remove a comment");
    const github = createInMemoryGitHub();
    const logger = createRecordingLogger();

    const outcome = await runRatchet({
      cwd: fixture.directory,
      inputs: inputs({ autoPrune: true }),
      event: push(headSha),
      github: github.client,
      logger,
      files: { outputPath: undefined, summaryPath: undefined },
    });

    expect(outcome.failed).toBe(false);
    expect(github.branches.get("eslint-ratchet/prune-suppressions")).toBe(headSha);
    expect(github.fileUpdates).toEqual([
      expect.objectContaining({
        path: "eslint-suppressions.json",
        branch: "eslint-ratchet/prune-suppressions",
      }),
    ]);
    expect(JSON.parse(github.fileUpdates[0]?.content ?? "")).toEqual({
      "src/values.js": { "agent-comments/no-comments": { count: 1 } },
    });
    expect(github.pullRequests).toEqual([
      expect.objectContaining({ base: "main", title: "Prune ESLint suppressions" }),
    ]);
    expect(fixture.read("eslint-suppressions.json")).toContain('"count": 2');
  });

  it("opens no pull request when nothing can be pruned", async () => {
    const github = createInMemoryGitHub();

    const outcome = await runRatchet({
      cwd: fixture.directory,
      inputs: inputs({ autoPrune: true }),
      event: push(baseSha),
      github: github.client,
      logger: createRecordingLogger(),
      files: { outputPath: undefined, summaryPath: undefined },
    });

    expect(outcome).toEqual({ failed: false, remaining: 2, tokens: 0 });
    expect(github.pullRequests).toEqual([]);
  });
});
