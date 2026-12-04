import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { isRecord, readPath, readString } from "./json.js";

export const MINIMUM_ESLINT_VERSION = { major: 9, minor: 24 } as const;

export interface InstalledEslint {
  binPath: string;
  version: string;
}

function readBin(manifest: unknown): string {
  const bin = readPath(manifest, ["bin"]);
  const path = isRecord(bin) ? bin.eslint : bin;
  if (typeof path !== "string") {
    throw new Error("ESLint's package.json has no eslint bin.");
  }
  return path;
}

function resolveFrom(cwd: string, request: string): string {
  try {
    return createRequire(join(cwd, "package.json")).resolve(request);
  } catch {
    throw new Error(
      `ESLint is not installed in ${cwd}. Install your dependencies before this action runs.`,
    );
  }
}

export function findInstalledEslint(cwd: string): InstalledEslint {
  const manifestPath = resolveFrom(cwd, "eslint/package.json");
  const manifest: unknown = JSON.parse(readFileSync(manifestPath, "utf8"));
  return {
    binPath: join(dirname(manifestPath), readBin(manifest)),
    version: readString(manifest, ["version"], "ESLint's package.json"),
  };
}

export function unsupportedVersionMessage(installed: string): string | undefined {
  const { major, minor } = MINIMUM_ESLINT_VERSION;
  const [installedMajor = Number.NaN, installedMinor = Number.NaN] = installed
    .split(".")
    .map(Number);
  if (installedMajor > major || (installedMajor === major && installedMinor >= minor)) {
    return undefined;
  }
  return `ESLint ${installed} is installed. This action needs ESLint ${major}.${minor}.0 or later, the first version with bulk suppressions.`;
}
