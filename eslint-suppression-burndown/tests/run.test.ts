import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { EVENT_KINDS, type ActionEvent } from "../src/event.js";
import { UNPRUNED_POLICIES, type Inputs } from "../src/inputs.js";
import { reportMarker } from "../src/report.js";
import { normalizeLocation, reportSubject, runAction } from "../src/run.js";
import type { SuppressionLinter } from "../src/suppression-linter.js";
import type { Logger } from "../src/workflow.js";
import { createInMemoryGitHub, type InMemoryGitHub } from "./in-memory-github-client.js";
import {
  createInMemorySourceHistory,
  createInMemoryWorkingTree,
  createStubSuppressionLinter,
  type InMemorySourceHistory,
  type InMemoryWorkingTree,
} from "./in-memory-project.js";

const MERGE_BASE = "mergebase";

const HEAD = "head";

const suppressions = (counts: Record<string, Record<string, number>>): string =>
  JSON.stringify(
    Object.fromEntries(
      Object.entries(counts).map(([file, rules]) => [
        file,
        Object.fromEntries(Object.entries(rules).map(([rule, count]) => [rule, { count }])),
      ]),
    ),
  );

const inputs = (overrides: Partial<Inputs> = {}): Inputs => ({
  workingDirectory: ".",
  rules: [],
  suppressionsLocation: "eslint-suppressions.json",
  unpruned: UNPRUNED_POLICIES.fail,
  comment: true,
  autoPrune: false,
  pruneBranch: "eslint-suppression-burndown/prune",
  githubToken: "unused",
  ...overrides,
});

const silentLogger = (): Logger & { errors: string[]; warnings: string[] } => {
  const errors: string[] = [];
  const warnings: string[] = [];
  return {
    errors,
    warnings,
    info: () => {},
    warning: (message) => warnings.push(message),
    error: (message) => errors.push(message),
  };
};

const MARKER = reportMarker(reportSubject(inputs()));

interface Project {
  history: InMemorySourceHistory;
  workingTree: InMemoryWorkingTree;
  github: InMemoryGitHub;
  suppressionLinter: SuppressionLinter;
}

let workflowDirectory: string;

beforeEach(() => {
  workflowDirectory = mkdtempSync(join(tmpdir(), "eslint-suppression-burndown-workflow-"));
  writeFileSync(join(workflowDirectory, "summary.md"), "");
});

afterEach(() => {
  rmSync(workflowDirectory, { recursive: true, force: true });
});

const summary = (): string => readFileSync(join(workflowDirectory, "summary.md"), "utf8");

function createProject(overrides: Partial<Project> = {}): Project {
  const history = createInMemorySourceHistory(MERGE_BASE);
  const committed = suppressions({ "src/a.js": { "agent-comments/no-comments": 2 } });
  history.commits.set(MERGE_BASE, new Map([["eslint-suppressions.json", committed]]));
  history.commits.set(HEAD, new Map([["eslint-suppressions.json", committed]]));
  const workingTree = createInMemoryWorkingTree();
  workingTree.files.set("eslint-suppressions.json", committed);
  return {
    history,
    workingTree,
    github: createInMemoryGitHub(),
    suppressionLinter: createStubSuppressionLinter("10.16.0", { exitCode: 0, output: "" }),
    ...overrides,
  };
}

const PULL_REQUEST: ActionEvent = { kind: EVENT_KINDS.pullRequest, number: 7, baseSha: "base" };

const PUSH: ActionEvent = {
  kind: EVENT_KINDS.push,
  ref: "refs/heads/main",
  sha: HEAD,
  defaultBranch: "main",
};

async function run(project: Project, event: ActionEvent, overrides: Partial<Inputs> = {}) {
  const logger = silentLogger();
  const outcome = await runAction({
    inputs: inputs(overrides),
    event,
    github: project.github.client,
    history: project.history,
    workingTree: project.workingTree,
    suppressionLinter: project.suppressionLinter,
    logger,
    files: { outputPath: undefined, summaryPath: join(workflowDirectory, "summary.md") },
  });
  return { outcome, logger };
}

describe("runAction", () => {
  it("fails on an ESLint older than 9.24.0", async () => {
    const project = createProject({
      suppressionLinter: createStubSuppressionLinter("9.23.0", { exitCode: 0, output: "" }),
    });

    const { outcome, logger } = await run(project, PULL_REQUEST);

    expect(outcome.failed).toBe(true);
    expect(logger.errors).toEqual([expect.stringContaining("ESLint 9.23.0 is installed.")]);
  });

  it("fails when ESLint cannot lint the project", async () => {
    const project = createProject({
      suppressionLinter: createStubSuppressionLinter("10.16.0", { exitCode: 2, output: "Oops" }),
    });

    const { outcome, logger } = await run(project, PULL_REQUEST);

    expect(outcome.failed).toBe(true);
    expect(logger.errors).toEqual(["ESLint exited with code 2: it could not lint the project."]);
  });

  it("diffs the merge base, with renames followed, against the pruned head", async () => {
    const project = createProject({
      suppressionLinter: createStubSuppressionLinter("10.16.0", {
        exitCode: 0,
        output: "",
        prunedText: suppressions({ "src/b.js": { "agent-comments/no-comments": 1 } }),
      }),
    });
    project.history.renamed.set("src/a.js", "src/b.js");
    project.workingTree.files.set(
      "eslint-suppressions.json",
      suppressions({ "src/b.js": { "agent-comments/no-comments": 2 } }),
    );

    const { outcome } = await run(project, PULL_REQUEST, { unpruned: UNPRUNED_POLICIES.warn });

    expect(outcome).toEqual({
      failed: false,
      remaining: 1,
      diff: {
        rules: [{ rule: "agent-comments/no-comments", before: 2, after: 1, change: -1 }],
        total: { before: 2, after: 1, change: -1 },
      },
    });
    expect(project.github.comments[0]?.body).toContain(
      "| `agent-comments/no-comments` | 2 | 1 | -1 |",
    );
  });

  it("limits every count to the rule filter", async () => {
    const project = createProject();
    project.workingTree.files.set(
      "eslint-suppressions.json",
      suppressions({ "src/a.js": { "agent-comments/no-comments": 2, "no-console": 1 } }),
    );

    const filtered = await run(project, PULL_REQUEST, { rules: ["agent-comments/"] });
    const everyRule = await run(project, PULL_REQUEST);

    expect(filtered.outcome.failed).toBe(false);
    expect(everyRule.outcome.failed).toBe(true);
    expect(everyRule.logger.errors).toEqual([
      expect.stringContaining("src/a.js: no-console suppressions went from 0 to 1"),
    ]);
  });

  it("updates the comment that starts with its marker on the next run", async () => {
    const project = createProject();
    project.github.comments.push({ id: 99, body: `A person quoting ${MARKER}` });

    await run(project, PULL_REQUEST);
    await run(project, PULL_REQUEST);

    expect(project.github.comments).toHaveLength(2);
    expect(project.github.comments[1]?.body.startsWith(MARKER)).toBe(true);
  });

  it("keeps one comment per working directory, file and rule filter", async () => {
    const project = createProject();

    await run(project, PULL_REQUEST);
    await run(project, PULL_REQUEST, { rules: ["agent-comments/"] });
    await run(project, PULL_REQUEST, { rules: ["agent-comments/"] });

    expect(project.github.comments).toHaveLength(2);
  });

  it("reports the head counts as the starting point when the merge base has no file", async () => {
    const project = createProject();
    project.history.commits.set(MERGE_BASE, new Map());

    const { outcome, logger } = await run(project, PULL_REQUEST);

    expect(outcome).toEqual({
      failed: false,
      remaining: 2,
      diff: {
        rules: [{ rule: "agent-comments/no-comments", before: 0, after: 2, change: 2 }],
        total: { before: 0, after: 2, change: 2 },
      },
    });
    expect(logger.errors).toEqual([]);
    expect(logger.warnings).toEqual([]);
    expect(project.github.comments[0]?.body).toContain("these counts are the starting point");
  });

  it("warns when the file is missing but the merge base has one", async () => {
    const project = createProject();
    project.workingTree.files.delete("eslint-suppressions.json");

    const { logger } = await run(project, PULL_REQUEST);

    expect(logger.warnings).toEqual([
      "eslint-suppressions.json is missing, but the merge base has one. Check suppressions-location and working-directory.",
    ]);
  });

  it("writes the report to the job summary when the token cannot write", async () => {
    const project = createProject({ github: createInMemoryGitHub({ writeStatus: 403 }) });

    const { outcome, logger } = await run(project, PULL_REQUEST);

    expect(outcome.failed).toBe(false);
    expect(logger.errors).toEqual([]);
    expect(summary()).toContain(MARKER);
  });

  it("writes the report to the job summary when comments are off", async () => {
    const project = createProject();

    await run(project, PULL_REQUEST, { comment: false });

    expect(project.github.comments).toEqual([]);
    expect(summary()).toContain("| **Total** | 2 | 2 | 0 |");
  });
});

describe("runAction with auto-prune on a push to the default branch", () => {
  const prunable = () =>
    createProject({
      suppressionLinter: createStubSuppressionLinter("10.16.0", {
        exitCode: 0,
        output: "",
        prunedText: suppressions({ "src/a.js": { "agent-comments/no-comments": 1 } }),
      }),
    });

  it("opens a pull request with the pruned file", async () => {
    const project = prunable();

    const { outcome } = await run(project, PUSH, { autoPrune: true });

    expect(outcome.failed).toBe(false);
    expect(project.github.branches.get("eslint-suppression-burndown/prune")).toBe(HEAD);
    expect(project.github.fileUpdates).toEqual([
      expect.objectContaining({ blobSha: `blob:${HEAD}:eslint-suppressions.json` }),
    ]);
    expect(project.github.pullRequests).toHaveLength(1);
  });

  it("refuses to use the default branch as prune-branch", async () => {
    const project = prunable();

    const { outcome, logger } = await run(project, PUSH, { autoPrune: true, pruneBranch: "main" });

    expect(outcome.failed).toBe(true);
    expect(logger.errors).toEqual([expect.stringContaining("is the default branch")]);
    expect(project.github.fileUpdates).toEqual([]);
    expect(project.github.branches.size).toBe(0);
  });

  it("opens no pull request when nothing can be pruned", async () => {
    const project = createProject();

    const { outcome } = await run(project, PUSH, { autoPrune: true });

    expect(outcome).toEqual({
      failed: false,
      remaining: 2,
      diff: { rules: [], total: { before: 2, after: 2, change: 0 } },
    });
    expect(project.github.pullRequests).toEqual([]);
  });

  it("updates the open pull request's body on the next prune", async () => {
    const project = prunable();
    await run(project, PUSH, { autoPrune: true });
    project.workingTree.files.set(
      "eslint-suppressions.json",
      suppressions({ "src/a.js": { "agent-comments/no-comments": 5 } }),
    );

    await run(project, PUSH, { autoPrune: true });

    expect(project.github.pullRequests).toHaveLength(1);
    expect(project.github.pullRequests[0]?.body).toContain(
      "| `agent-comments/no-comments` | 5 | 1 | -4 |",
    );
  });

  it("closes the open pull request when nothing is left to prune", async () => {
    const project = prunable();
    await run(project, PUSH, { autoPrune: true });
    const pruned = suppressions({ "src/a.js": { "agent-comments/no-comments": 1 } });
    project.workingTree.files.set("eslint-suppressions.json", pruned);

    const { outcome } = await run(project, PUSH, { autoPrune: true });

    expect(outcome.failed).toBe(false);
    expect(project.github.pullRequests[0]?.state).toBe("closed");
  });
});

describe("normalizeLocation", () => {
  it.each([
    ["eslint-suppressions.json", "eslint-suppressions.json"],
    ["./config/suppressions.json", "config/suppressions.json"],
    ["config\\suppressions.json", "config/suppressions.json"],
    ["apps/web/", "apps/web"],
    [".", "."],
  ])("normalizes %s", (location, expected) => {
    expect(normalizeLocation(location)).toBe(expected);
  });
});

describe("reportSubject", () => {
  it("gives a working directory with a trailing slash the same marker", () => {
    expect(reportMarker(reportSubject(inputs({ workingDirectory: "apps/web/" })))).toBe(
      reportMarker(reportSubject(inputs({ workingDirectory: "apps/web" }))),
    );
  });
});
