import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { devNull, tmpdir } from "node:os";
import { dirname, join } from "node:path";

import { createGitHistory, type SuppressionHistory } from "../../src/history.js";

export type Counts = Record<string, Record<string, number>>;

export interface GitRepository {
  root: string;
  git(...args: string[]): string;
  commit(date: string, counts: Counts, file?: string): void;
  commitAll(date: string, message: string): void;
  writeWorking(counts: Counts, file?: string): void;
  history(directory?: string): SuppressionHistory;
  worktree(branch: string): string;
}

const DEFAULT_FILE = "eslint-suppressions.json";

const suppressionsJson = (counts: Counts): string =>
  `${JSON.stringify(
    Object.fromEntries(
      Object.entries(counts).map(([file, rules]) => [
        file,
        Object.fromEntries(Object.entries(rules).map(([rule, count]) => [rule, { count }])),
      ]),
    ),
    null,
    2,
  )}\n`;

const roots: string[] = [];

export function removeRepositories(): void {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
}

const temporaryDirectory = (): string => {
  const directory = mkdtempSync(join(tmpdir(), "suppression-burndown-"));
  roots.push(directory);
  return directory;
};

const isolatedGit = { GIT_CONFIG_GLOBAL: devNull, GIT_CONFIG_NOSYSTEM: "1" };

export function createRepository(): GitRepository {
  const root = temporaryDirectory();
  const run = (args: readonly string[], env: Record<string, string> = {}): string => {
    const result = spawnSync("git", args, {
      cwd: root,
      encoding: "utf8",
      env: { ...process.env, ...isolatedGit, ...env },
    });
    if (result.status !== 0) throw new Error(`git ${args.join(" ")}: ${result.stderr}`);
    return result.stdout.trim();
  };
  run(["init", "-q", "-b", "main"]);
  run(["config", "user.name", "test"]);
  run(["config", "user.email", "test@example.com"]);
  const writeWorking = (counts: Counts, file = DEFAULT_FILE) => {
    const path = join(root, file);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, suppressionsJson(counts));
  };
  const commitAll = (date: string, message: string) => {
    run(["add", "-A"]);
    run(["commit", "-q", "--allow-empty", "-m", message], {
      GIT_AUTHOR_DATE: date,
      GIT_COMMITTER_DATE: date,
    });
  };
  return {
    root,
    git: (...args) => run(args),
    commit(date, counts, file = DEFAULT_FILE) {
      writeWorking(counts, file);
      commitAll(date, `suppressions at ${date}`);
    },
    commitAll,
    writeWorking,
    history: (directory = "") => createGitHistory(join(root, directory)),
    worktree(branch) {
      const directory = join(temporaryDirectory(), branch);
      run(["worktree", "add", "-q", directory, branch]);
      return directory;
    },
  };
}
