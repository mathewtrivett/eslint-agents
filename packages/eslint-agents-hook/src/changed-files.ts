import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { promisify } from "node:util";

import { isInside } from "./paths.js";

const execFileAsync = promisify(execFile);

const statusCodeLength = 2;
const pathStart = statusCodeLength + 1;

async function git(cwd: string, args: readonly string[]): Promise<string | undefined> {
  try {
    const { stdout } = await execFileAsync("git", [...args], { cwd, maxBuffer: 2 ** 26 });
    return stdout;
  } catch {
    return undefined;
  }
}

export function changedPaths(porcelain: string): readonly string[] {
  const records = porcelain.split("\0");
  const paths: string[] = [];
  let index = 0;
  while (index < records.length) {
    const record = records[index] ?? "";
    const status = record.slice(0, statusCodeLength);
    const movedFrom = /[RC]/.test(status);
    if (record.length > pathStart && !status.includes("D")) paths.push(record.slice(pathStart));
    index += movedFrom ? 2 : 1;
  }
  return paths;
}

export async function changedFiles(projectDir: string): Promise<readonly string[]> {
  const root = await git(projectDir, ["rev-parse", "--show-toplevel"]);
  if (root === undefined) return [];
  const status = await git(projectDir, ["status", "--porcelain=v1", "-z", "--untracked-files=all"]);
  if (status === undefined) return [];
  return changedPaths(status)
    .map((path) => join(root.trim(), path))
    .filter((path) => existsSync(path) && isInside(projectDir, path));
}
