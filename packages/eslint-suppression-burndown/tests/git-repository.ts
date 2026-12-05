import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

import { createGitHistory, type SuppressionHistory } from "../src/history.js";

export type Counts = Record<string, Record<string, number>>;

export interface GitRepository {
  root: string;
  git(...args: string[]): string;
  commit(date: string, counts: Counts, file?: string): void;
  writeWorking(counts: Counts, file?: string): void;
  history(): SuppressionHistory;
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

const readWorkingFile =
  (root: string) =>
  (path: string): string | undefined => {
    try {
      return readFileSync(join(root, path), "utf8");
    } catch {
      return undefined;
    }
  };

export function createRepository(): GitRepository {
  const root = mkdtempSync(join(tmpdir(), "suppression-burndown-"));
  roots.push(root);
  const run = (args: readonly string[], env: Record<string, string> = {}): string => {
    const result = spawnSync("git", args, {
      cwd: root,
      encoding: "utf8",
      env: { ...process.env, ...env },
    });
    if (result.status !== 0) throw new Error(`git ${args.join(" ")}: ${result.stderr}`);
    return result.stdout.trim();
  };
  run(["init", "-q", "-b", "main"]);
  run(["config", "user.name", "test"]);
  run(["config", "user.email", "test@example.com"]);
  run(["config", "commit.gpgsign", "false"]);
  const writeWorking = (counts: Counts, file = DEFAULT_FILE) => {
    const path = join(root, file);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, suppressionsJson(counts));
  };
  return {
    root,
    git: (...args) => run(args),
    commit(date, counts, file = DEFAULT_FILE) {
      writeWorking(counts, file);
      run(["add", "-A"]);
      run(["commit", "-q", "--allow-empty", "-m", `suppressions at ${date}`], {
        GIT_AUTHOR_DATE: date,
        GIT_COMMITTER_DATE: date,
      });
    },
    writeWorking,
    history: () => createGitHistory(root, readWorkingFile(root)),
  };
}
