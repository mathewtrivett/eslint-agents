import { readFileSync } from "node:fs";
import { relative, resolve } from "node:path";

import { runCommand } from "./command.js";

export interface Revision {
  commit: string;
  date: string;
}

export interface LogRange {
  after?: string;
  since?: string;
  until?: string;
  limit?: number;
}

export interface GitRepository {
  isShallow(): boolean;
  firstParentLog(path: string, range: LogRange): Revision[];
  mergeBase(revision: string): Revision;
  show(commit: string, path: string): string | undefined;
  readWorkingTree(path: string): string | undefined;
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

const logArguments = ({ after, since, until, limit }: LogRange): string[] => [
  ...(limit === undefined ? [] : [`-${limit}`]),
  ...(since === undefined ? [] : [`--since=${since}`]),
  ...(until === undefined ? [] : [`--until=${until}`]),
  ...(after === undefined ? [] : [`${after}..HEAD`]),
];

export function createGitRepository(cwd: string): GitRepository {
  const tryGit = (args: readonly string[]) => runCommand("git", args, cwd);

  const git = (args: readonly string[]): string => {
    const result = tryGit(args);
    if (result.exitCode !== 0) {
      throw new Error(`git ${args.join(" ")} failed: ${result.stderr.trim()}`);
    }
    return result.stdout;
  };

  const revisionOf = (commit: string): Revision => {
    const [found] = parseLog(git(["log", "-1", LOG_FORMAT, commit]));
    if (found === undefined) throw new Error(`Could not read commit ${commit}.`);
    return found;
  };

  return {
    isShallow: () => git(["rev-parse", "--is-shallow-repository"]).trim() === "true",
    firstParentLog: (path, range) =>
      parseLog(git(["log", "--first-parent", LOG_FORMAT, ...logArguments(range), "--", path])),
    mergeBase(revision) {
      const result = tryGit(["merge-base", revision, "HEAD"]);
      if (result.exitCode !== 0) {
        throw new Error(
          `No merge base of ${revision} and HEAD. Fetch ${revision} and enough history to reach it.`,
        );
      }
      return revisionOf(result.stdout.trim());
    },
    show(commit, path) {
      const object = `${commit}:./${relative(cwd, resolve(cwd, path))}`;
      return tryGit(["cat-file", "-e", object]).exitCode === 0 ? git(["show", object]) : undefined;
    },
    readWorkingTree(path) {
      try {
        return readFileSync(resolve(cwd, path), "utf8");
      } catch {
        return undefined;
      }
    },
  };
}
