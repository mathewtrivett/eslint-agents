import { readFileSync } from "node:fs";
import { relative, resolve } from "node:path";

import { type CommandResult, runCommand } from "./command.js";

export interface Revision {
  commit: string;
  date: string;
}

export interface SuppressionHistory {
  changes(path: string, since: string | undefined): readonly Revision[];
  changesAfter(path: string, commit: string): readonly Revision[];
  lastChangeBefore(path: string, date: string): Revision | undefined;
  mergeBase(revision: string): Revision;
  readAt(commit: string, path: string): string | undefined;
  readCurrent(path: string): string | undefined;
}

const FIELD_SEPARATOR = "\t";

const LOG_FORMAT = `--format=%H${FIELD_SEPARATOR}%cI`;

const parseLog = (log: string): Revision[] =>
  log
    .split("\n")
    .filter((line) => line !== "")
    .map((line) => {
      const [commit = "", date = ""] = line.split(FIELD_SEPARATOR);
      return { commit, date: new Date(date).toISOString() };
    });

interface Git {
  run(args: readonly string[]): string;
  tryRun(args: readonly string[]): CommandResult;
}

const createGit = (cwd: string): Git => {
  const tryRun = (args: readonly string[]) => runCommand("git", args, cwd);
  return {
    tryRun,
    run(args) {
      const result = tryRun(args);
      if (result.exitCode !== 0) {
        throw new Error(`git ${args.join(" ")} failed: ${result.stderr.trim()}`);
      }
      return result.stdout;
    },
  };
};

const firstParentLog = (git: Git, args: readonly string[], path: string): Revision[] =>
  parseLog(git.run(["log", "--first-parent", LOG_FORMAT, ...args, "--", path]));

const fullFirstParentLog = (git: Git, args: readonly string[], path: string): Revision[] => {
  if (git.run(["rev-parse", "--is-shallow-repository"]).trim() === "true") {
    throw new Error(
      "The clone is shallow, so the history of the suppressions file is cut short. Fetch the whole history, for example with fetch-depth: 0 in actions/checkout.",
    );
  }
  return firstParentLog(git, args, path).toReversed();
};

const findMergeBase = (git: Git, revision: string): Revision => {
  const result = git.tryRun(["merge-base", revision, "HEAD"]);
  if (result.exitCode !== 0) {
    throw new Error(
      `No merge base of ${revision} and HEAD. Fetch ${revision} and enough history to reach it.`,
    );
  }
  const commit = result.stdout.trim();
  const [found] = parseLog(git.run(["log", "-1", LOG_FORMAT, commit]));
  if (found === undefined) throw new Error(`Could not read commit ${commit}.`);
  return found;
};

const readWorkingFile = (cwd: string, path: string): string | undefined => {
  try {
    return readFileSync(resolve(cwd, path), "utf8");
  } catch {
    return undefined;
  }
};

export function createGitHistory(cwd: string): SuppressionHistory {
  const git = createGit(cwd);
  return {
    changes: (path, since) =>
      fullFirstParentLog(git, since === undefined ? [] : [`--since=${since}`], path),
    changesAfter: (path, commit) => fullFirstParentLog(git, [`${commit}..HEAD`], path),
    lastChangeBefore: (path, date) => firstParentLog(git, ["-1", `--until=${date}`], path)[0],
    mergeBase: (revision) => findMergeBase(git, revision),
    readAt(commit, path) {
      const object = `${commit}:./${relative(cwd, resolve(cwd, path))}`;
      return git.tryRun(["cat-file", "-e", object]).exitCode === 0
        ? git.run(["show", object])
        : undefined;
    },
    readCurrent: (path) => readWorkingFile(cwd, path),
  };
}
