import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { EVENT_KINDS, type ActionEvent } from "../src/event.js";
import { UNPRUNED_POLICIES, type Inputs } from "../src/inputs.js";
import { findInstalledEslint } from "../src/installed-eslint.js";
import { runAction } from "../src/run.js";
import { createGitSourceHistory } from "../src/source-history.js";
import { createEslintCli } from "../src/suppression-linter.js";
import type { Logger } from "../src/workflow.js";
import { createFileWorkingTree } from "../src/working-tree.js";
import {
  createFixtureRepository,
  ESLINT_PACKAGES,
  eslintVersion,
  type FixtureRepository,
} from "./fixture-repository.js";
import { createInMemoryGitHub, type InMemoryGitHub } from "./in-memory-github-client.js";

const TWO_COMMENTS = `// the first value
const a = 1;
// the second value is one more
export const b = a + 1;
`;

const ONE_COMMENT = `// the first value
const a = 1;
export const b = a + 1;
`;

const THREE_COMMENTS = `${TWO_COMMENTS}// the third value
export const c = 3;
`;

const OTHER_WITH_COMMENT = "// another value\nexport const d = 4;\n";

const OTHER_WITHOUT_COMMENT = "export const d = 4;\n";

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

const errors = (logger: RecordingLogger): string[] =>
  logger.lines.filter((line) => line.level === "error").map((line) => line.message);

const warnings = (logger: RecordingLogger): string[] =>
  logger.lines.filter((line) => line.level === "warning").map((line) => line.message);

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

let workflowDirectory: string;

beforeEach(() => {
  workflowDirectory = mkdtempSync(join(tmpdir(), "eslint-suppression-burndown-workflow-"));
  writeFileSync(join(workflowDirectory, "summary.md"), "");
});

afterEach(() => {
  rmSync(workflowDirectory, { recursive: true, force: true });
});

interface RunOptions {
  inputs?: Partial<Inputs>;
  github?: InMemoryGitHub;
}

async function runIn(cwd: string, event: ActionEvent, options: RunOptions = {}) {
  const github = options.github ?? createInMemoryGitHub();
  const logger = createRecordingLogger();
  const eslint = findInstalledEslint(cwd);
  const outcome = await runAction({
    inputs: inputs(options.inputs),
    event,
    github: github.client,
    history: createGitSourceHistory(cwd),
    workingTree: createFileWorkingTree(cwd),
    suppressionLinter: createEslintCli(eslint, cwd),
    logger,
    files: { outputPath: undefined, summaryPath: join(workflowDirectory, "summary.md") },
  });
  return { outcome, github, logger, report: github.comments[0]?.body ?? "" };
}

const pullRequest = (baseSha: string): ActionEvent => ({
  kind: EVENT_KINDS.pullRequest,
  number: 7,
  baseSha,
});

describe.each(ESLINT_PACKAGES)("runAction with real git and %s", (eslintPackage) => {
  let fixture: FixtureRepository;
  let baseSha: string;

  beforeEach(() => {
    fixture = createFixtureRepository({ eslintPackage });
    fixture.write("src/values.js", TWO_COMMENTS);
    expect(fixture.eslint("--suppress-all", ".")).toBe(0);
    baseSha = fixture.commit("Base");
  });

  afterEach(() => {
    fixture.remove();
  });

  const runOnPullRequest = (options: RunOptions = {}) =>
    runIn(fixture.project, pullRequest(baseSha), options);

  it(`runs ESLint ${eslintVersion(eslintPackage)}`, () => {
    expect(findInstalledEslint(fixture.project).version).toBe(eslintVersion(eslintPackage));
  });

  it("fails when a suppression count increases", async () => {
    fixture.write("src/values.js", THREE_COMMENTS);
    expect(fixture.eslint("--suppress-all", ".")).toBe(0);
    fixture.commit("Suppress a new comment");

    const { outcome, logger, report } = await runOnPullRequest();

    expect(outcome.failed).toBe(true);
    expect(errors(logger)).toEqual([
      expect.stringContaining(
        "src/values.js: agent-comments/no-comments suppressions went from 2 to 3",
      ),
    ]);
    expect(report).toContain("| `agent-comments/no-comments` | 2 | 3 | +1 |");
  });

  it("fails on prunable suppressions when unpruned is fail", async () => {
    fixture.write("src/values.js", ONE_COMMENT);
    fixture.commit("Remove a comment");

    const { outcome, logger } = await runOnPullRequest();

    expect(outcome.failed).toBe(true);
    expect(errors(logger)).toEqual([
      expect.stringContaining("Suppressions in eslint-suppressions.json that no longer occur: 1."),
    ]);
  });

  it("warns on prunable suppressions when unpruned is warn", async () => {
    fixture.write("src/values.js", ONE_COMMENT);
    fixture.commit("Remove a comment");

    const { outcome, logger, report } = await runOnPullRequest({
      inputs: { unpruned: UNPRUNED_POLICIES.warn },
    });

    expect(outcome.failed).toBe(false);
    expect(errors(logger)).toEqual([]);
    expect(warnings(logger)).toEqual([expect.stringContaining("no longer occur")]);
    expect(report).toContain("This is a warning.");
  });

  it("passes and reports the prune diff when suppressions are pruned", async () => {
    fixture.write("src/values.js", ONE_COMMENT);
    expect(fixture.eslint("--prune-suppressions", ".")).toBe(0);
    fixture.commit("Remove a comment and prune");

    const { outcome, logger, report } = await runOnPullRequest();

    expect(errors(logger)).toEqual([]);
    expect(outcome).toEqual({
      failed: false,
      remaining: 1,
      diff: {
        rules: [{ rule: "agent-comments/no-comments", before: 2, after: 1, change: -1 }],
        total: { before: 2, after: 1, change: -1 },
      },
    });
    expect(report).toMatch(/^<!-- eslint-suppression-burndown:[0-9a-f]{12} -->/);
    expect(report).toContain("| `agent-comments/no-comments` | 2 | 1 | -1 |");
    expect(report).toContain("| **Total** | 2 | 1 | -1 |");
    expect(report).not.toContain("### Problems");
  });

  it("fails on a new violation that is not suppressed", async () => {
    fixture.write("src/log.js", 'import { b } from "./values.js";\n\nconsole.log(b);\n');
    fixture.commit("Log a value");

    const { outcome, logger } = await runOnPullRequest();

    expect(outcome.failed).toBe(true);
    expect(errors(logger)).toEqual([expect.stringContaining("violations that are not suppressed")]);
    expect(logger.lines.some((line) => line.message.includes("no-console"))).toBe(true);
  });

  it("passes a renamed file with the same counts", async () => {
    fixture.git("mv", "src/values.js", "src/renamed.js");
    expect(fixture.eslint("--prune-suppressions", ".")).toBe(1);
    expect(fixture.eslint("--suppress-all", ".")).toBe(0);
    fixture.commit("Rename the file");

    const { outcome, logger, report } = await runOnPullRequest();

    expect(errors(logger)).toEqual([]);
    expect(outcome.failed).toBe(false);
    expect(report).toContain("| **Total** | 2 | 2 | 0 |");
  });

  it("fails a renamed file whose count increased", async () => {
    fixture.git("mv", "src/values.js", "src/renamed.js");
    fixture.write("src/renamed.js", THREE_COMMENTS);
    expect(fixture.eslint("--prune-suppressions", ".")).toBe(1);
    expect(fixture.eslint("--suppress-all", ".")).toBe(0);
    fixture.commit("Rename the file and add a comment");

    const { outcome, logger } = await runOnPullRequest();

    expect(outcome.failed).toBe(true);
    expect(errors(logger)).toEqual([
      expect.stringContaining(
        "src/renamed.js: agent-comments/no-comments suppressions went from 2 to 3",
      ),
    ]);
  });

  it("counts only the rules in the filter", async () => {
    fixture.write("src/log.js", "console.log(1);\n");
    expect(fixture.eslint("--suppress-all", ".")).toBe(0);
    const logBaseSha = fixture.commit("Suppress a log");
    fixture.write("src/log.js", "console.log(1);\nconsole.log(2);\n");
    expect(fixture.eslint("--suppress-all", ".")).toBe(0);
    fixture.commit("Suppress another log");
    const event = pullRequest(logBaseSha);

    const pluginOnly = await runIn(fixture.project, event, {
      inputs: { rules: ["agent-comments/"] },
    });
    const everyRule = await runIn(fixture.project, event);

    expect(pluginOnly.outcome).toMatchObject({ failed: false, remaining: 2 });
    expect(everyRule.outcome).toMatchObject({ failed: true, remaining: 4 });
    expect(errors(everyRule.logger)).toEqual([
      expect.stringContaining("src/log.js: no-console suppressions went from 1 to 2"),
    ]);
  });

  describe("when main moved after the branch point", () => {
    let mainSha: string;

    beforeEach(() => {
      fixture.write("src/other.js", OTHER_WITH_COMMENT);
      expect(fixture.eslint("--suppress-all", ".")).toBe(0);
      fixture.commit("Add another file");
      fixture.git("checkout", "--quiet", "-b", "feature");
      fixture.write("src/values.js", ONE_COMMENT);
      expect(fixture.eslint("--prune-suppressions", ".")).toBe(0);
      fixture.commit("Remove a comment and prune");
      fixture.git("checkout", "--quiet", "main");
      fixture.write("src/other.js", OTHER_WITHOUT_COMMENT);
      expect(fixture.eslint("--prune-suppressions", ".")).toBe(0);
      mainSha = fixture.commit("Remove the other comment on main");
    });

    const expectOnlyThePullRequestsChange = (result: Awaited<ReturnType<typeof runIn>>) => {
      expect(errors(result.logger)).toEqual([]);
      expect(result.outcome.failed).toBe(false);
      expect(result.report).toMatch(/\| `agent-comments\/no-comments` \| \d+ \| \d+ \| -1 \|/);
      expect(result.report).not.toContain("### Problems");
    };

    it("compares the pull request head with the merge base", async () => {
      fixture.git("checkout", "--quiet", "feature");

      expectOnlyThePullRequestsChange(await runIn(fixture.project, pullRequest(mainSha)));
    });

    it("compares GitHub's merge commit with the merge base", async () => {
      fixture.git("checkout", "--quiet", "--detach", "main");
      fixture.git("merge", "--quiet", "--no-ff", "--no-edit", "feature");

      expectOnlyThePullRequestsChange(await runIn(fixture.project, pullRequest(mainSha)));
    });

    it("deepens a shallow clone of GitHub's merge commit by one commit", async () => {
      fixture.git("checkout", "--quiet", "-b", "merge", "main");
      fixture.git("merge", "--quiet", "--no-ff", "--no-edit", "feature");
      const clone = fixture.shallowClone("merge");
      try {
        expectOnlyThePullRequestsChange(await runIn(clone.project, pullRequest(mainSha)));
        expect(clone.git("rev-parse", "--is-shallow-repository")).toBe("true");
      } finally {
        clone.remove();
      }
    });

    it("unshallows a shallow clone of the pull request head when deepening is not enough", async () => {
      fixture.git("checkout", "--quiet", "feature");
      fixture.write("src/extra.js", "export const extra = 1;\n");
      fixture.commit("Add a second commit to the branch");
      const clone = fixture.shallowClone("feature");
      try {
        expect(clone.git("rev-parse", "--is-shallow-repository")).toBe("true");

        expectOnlyThePullRequestsChange(await runIn(clone.project, pullRequest(mainSha)));
        expect(clone.git("rev-parse", "--is-shallow-repository")).toBe("false");
      } finally {
        clone.remove();
      }
    });
  });
});

describe("runAction in a subdirectory of the repository", () => {
  let fixture: FixtureRepository;

  beforeEach(() => {
    fixture = createFixtureRepository({ eslintPackage: "eslint", projectDirectory: "app" });
    fixture.write("src/values.js", TWO_COMMENTS);
    expect(fixture.eslint("--suppress-all", ".")).toBe(0);
  });

  afterEach(() => {
    fixture.remove();
  });

  it("reads the base from the project's own path", async () => {
    const baseSha = fixture.commit("Base");
    fixture.write("src/values.js", ONE_COMMENT);
    expect(fixture.eslint("--prune-suppressions", ".")).toBe(0);
    fixture.commit("Remove a comment and prune");

    const { outcome, report } = await runIn(fixture.project, pullRequest(baseSha), {
      inputs: { workingDirectory: "app" },
    });

    expect(outcome).toEqual({
      failed: false,
      remaining: 1,
      diff: {
        rules: [{ rule: "agent-comments/no-comments", before: 2, after: 1, change: -1 }],
        total: { before: 2, after: 1, change: -1 },
      },
    });
    expect(report).toContain("| `agent-comments/no-comments` | 2 | 1 | -1 |");
  });

  it("commits the pruned file at its path from the repository root", async () => {
    fixture.commit("Base");
    fixture.write("src/values.js", ONE_COMMENT);
    const headSha = fixture.commit("Remove a comment");
    const github = createInMemoryGitHub();

    const { outcome } = await runIn(
      fixture.project,
      { kind: EVENT_KINDS.push, ref: "refs/heads/main", sha: headSha, defaultBranch: "main" },
      { inputs: { workingDirectory: "app", autoPrune: true }, github },
    );

    expect(outcome.failed).toBe(false);
    expect(github.fileUpdates).toEqual([
      expect.objectContaining({
        path: "app/eslint-suppressions.json",
        blobSha: fixture.git("rev-parse", `${headSha}:app/eslint-suppressions.json`),
      }),
    ]);
    expect(JSON.parse(github.fileUpdates[0]?.content ?? "")).toEqual({
      "src/values.js": { "agent-comments/no-comments": { count: 1 } },
    });
    expect(readFileSync(join(fixture.project, "eslint-suppressions.json"), "utf8")).toContain(
      '"count": 2',
    );
  });
});
