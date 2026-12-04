import { realpathSync } from "node:fs";
import { basename, dirname, isAbsolute, join, relative, sep } from "node:path";

import { hasErrorCode } from "./errors.js";

export function realPath(path: string): string {
  try {
    return realpathSync(path);
  } catch (error) {
    if (!hasErrorCode(error, "ENOENT")) throw error;
    const parent = dirname(path);
    return parent === path ? path : join(realPath(parent), basename(path));
  }
}

export function isInside(directory: string, path: string): boolean {
  const fromDirectory = relative(realPath(directory), realPath(path));
  return !(
    fromDirectory === ".." ||
    fromDirectory.startsWith(`..${sep}`) ||
    isAbsolute(fromDirectory)
  );
}
