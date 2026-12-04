import { runCommand } from "./command.js";

export interface SourceHistory {
  mergeBase(baseSha: string): string;
  readFile(commit: string, path: string): string | undefined;
  renames(fromCommit: string): ReadonlyMap<string, string>;
  blobSha(commit: string, path: string): string;
  repositoryPath(path: string): string;
}

const RENAME_STATUS = "R";

const COPY_STATUS = "C";

const relativeToCwd = (path: string): string => `./${path}`;

export function parseRenames(nameStatus: string): ReadonlyMap<string, string> {
  const fields = nameStatus.split("\0").filter((field) => field !== "");
  const renames = new Map<string, string>();
  let index = 0;
  while (index < fields.length) {
    const status = fields[index] ?? "";
    const pathCount = status.startsWith(RENAME_STATUS) || status.startsWith(COPY_STATUS) ? 2 : 1;
    const [from, to] = fields.slice(index + 1, index + 1 + pathCount);
    if (status.startsWith(RENAME_STATUS) && from !== undefined && to !== undefined) {
      renames.set(from, to);
    }
    index += 1 + pathCount;
  }
  return renames;
}

export function createGitSourceHistory(cwd: string): SourceHistory {
  const tryGit = (args: readonly string[]) => runCommand("git", args, cwd);

  const git = (args: readonly string[]): string => {
    const result = tryGit(args);
    if (result.exitCode !== 0) {
      throw new Error(`git ${args.join(" ")} failed: ${result.stderr.trim()}`);
    }
    return result.stdout;
  };

  const hasObject = (object: string): boolean => tryGit(["cat-file", "-e", object]).exitCode === 0;

  const findMergeBase = (baseSha: string): string | undefined => {
    const result = tryGit(["merge-base", baseSha, "HEAD"]);
    return result.exitCode === 0 ? result.stdout.trim() : undefined;
  };

  const isShallow = (): boolean => git(["rev-parse", "--is-shallow-repository"]).trim() === "true";

  return {
    mergeBase(baseSha) {
      if (!hasObject(`${baseSha}^{commit}`)) {
        git(["fetch", "--no-tags", "--depth=1", "origin", baseSha]);
      }
      const historyFetches = [
        ["fetch", "--no-tags", "--deepen=1", "origin", git(["rev-parse", "HEAD"]).trim()],
        ["fetch", "--no-tags", "--unshallow", "origin", baseSha],
      ];
      let found = findMergeBase(baseSha);
      for (const fetch of historyFetches) {
        if (found !== undefined || !isShallow()) {
          break;
        }
        git(fetch);
        found = findMergeBase(baseSha);
      }
      if (found === undefined) {
        throw new Error(`The base commit ${baseSha} and HEAD have no common ancestor.`);
      }
      return found;
    },
    readFile(commit, path) {
      const object = `${commit}:${relativeToCwd(path)}`;
      return hasObject(object) ? git(["show", object]) : undefined;
    },
    renames(fromCommit) {
      return parseRenames(
        git(["diff", "--find-renames", "--name-status", "--relative", "-z", fromCommit, "HEAD"]),
      );
    },
    blobSha: (commit, path) => git(["rev-parse", `${commit}:${relativeToCwd(path)}`]).trim(),
    repositoryPath: (path) => `${git(["rev-parse", "--show-prefix"]).trim()}${path}`,
  };
}
