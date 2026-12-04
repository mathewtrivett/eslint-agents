import { runCommand } from "./command.js";

const relativeToCwd = (path: string): string => `./${path}`;

function git(cwd: string, args: readonly string[]): string {
  const result = runCommand("git", args, cwd);
  if (result.exitCode !== 0) {
    throw new Error(`git ${args.join(" ")} failed: ${result.stderr.trim()}`);
  }
  return result.stdout;
}

const hasObject = (cwd: string, object: string): boolean =>
  runCommand("git", ["cat-file", "-e", object], cwd).exitCode === 0;

export function ensureCommit(cwd: string, sha: string): void {
  if (!hasObject(cwd, `${sha}^{commit}`)) {
    git(cwd, ["fetch", "--no-tags", "--depth=1", "origin", sha]);
  }
}

export function readFileAtCommit(cwd: string, sha: string, path: string): string | undefined {
  const object = `${sha}:${relativeToCwd(path)}`;
  return hasObject(cwd, object) ? git(cwd, ["show", object]) : undefined;
}

export const blobSha = (cwd: string, sha: string, path: string): string =>
  git(cwd, ["rev-parse", `${sha}:${relativeToCwd(path)}`]).trim();

export const repositoryPath = (cwd: string, path: string): string =>
  `${git(cwd, ["rev-parse", "--show-prefix"]).trim()}${path}`;
