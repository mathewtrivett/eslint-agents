import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

export interface WorkingTree {
  read(path: string): string | undefined;
}

export const createFileWorkingTree = (cwd: string): WorkingTree => ({
  read(path) {
    const absolute = join(cwd, path);
    return existsSync(absolute) ? readFileSync(absolute, "utf8") : undefined;
  },
});
