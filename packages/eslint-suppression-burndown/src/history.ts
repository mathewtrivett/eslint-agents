import { readFileSync } from "node:fs";
import { relative, resolve } from "node:path";

import { runCommand } from "./command.js";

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

export function createGitHistory(cwd: string): SuppressionHistory {
  const relativeToCwd = (path: string): string => `./${relative(cwd, resolve(cwd, path))}`;

  const tryGit = (args: readonly string[]) => runCommand("git", args, cwd);

  const git = (args: readonly string[]): string => {
    const result = tryGit(args);
    if (result.exitCode !== 0) {
      throw new Error(`git ${args.join(" ")} failed: ${result.stderr.trim()}`);
    }
    return result.stdout;
  };

  const isShallow = (): boolean => git(["rev-parse", "--is-shallow-repository"]).trim() === "true";

  const log = (args: readonly string[], path: string): Revision[] =>
    parseLog(git(["log", "--first-parent", LOG_FORMAT, ...args, "--", path]));

  const fullLog = (args: readonly string[], path: string): Revision[] => {
    if (isShallow()) {
      throw new Error(
        "The clone is shallow, so the history of the suppressions file is cut short. Fetch the whole history, for example with fetch-depth: 0 in actions/checkout.",
      );
    }
    return log(args, path).toReversed();
  };

  return {
    changes(path, since) {
      return fullLog(since === undefined ? [] : [`--since=${since}`], path);
    },
    changesAfter(path, commit) {
      return fullLog([`${commit}..HEAD`], path);
    },
    lastChangeBefore(path, date) {
      const [revision] = log(["-1", `--until=${date}`], path);
      return revision;
    },
    mergeBase(revision) {
      const result = tryGit(["merge-base", revision, "HEAD"]);
      if (result.exitCode !== 0) {
        throw new Error(
          `No merge base of ${revision} and HEAD. Fetch ${revision} and enough history to reach it.`,
        );
      }
      const commit = result.stdout.trim();
      const [found] = parseLog(git(["log", "-1", LOG_FORMAT, commit]));
      if (found === undefined) throw new Error(`Could not read commit ${commit}.`);
      return found;
    },
    readAt(commit, path) {
      const object = `${commit}:${relativeToCwd(path)}`;
      return tryGit(["cat-file", "-e", object]).exitCode === 0 ? git(["show", object]) : undefined;
    },
    readCurrent(path) {
      try {
        return readFileSync(resolve(cwd, path), "utf8");
      } catch {
        return undefined;
      }
    },
  };
}
