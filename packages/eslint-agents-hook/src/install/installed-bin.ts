import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, isAbsolute, join, relative, sep } from "node:path";

import { isRecord, parseJson } from "../json.js";
import { packageName } from "../package-name.js";

export type InstalledBin =
  | { readonly found: true; readonly binPath: string }
  | { readonly found: false; readonly reason: string };

const notInstalled = (projectDir: string): InstalledBin => ({
  found: false,
  reason: `${packageName} is not installed in ${projectDir}. Install it with npm install --save-dev ${packageName}.`,
});

const isWithin = (ancestor: string, path: string): boolean => {
  const fromAncestor = relative(ancestor, path);
  return !fromAncestor.startsWith("..") && !isAbsolute(fromAncestor);
};

const binOf = (manifest: unknown): string | undefined => {
  if (!isRecord(manifest)) return undefined;
  const bin = manifest.bin;
  if (typeof bin === "string") return bin;
  const named = isRecord(bin) ? bin[packageName] : undefined;
  return typeof named === "string" ? named : undefined;
};

export async function findInstalledBin(projectDir: string): Promise<InstalledBin> {
  const searchPaths = createRequire(join(projectDir, "package.json")).resolve.paths(packageName);
  const packageDir = (searchPaths ?? [])
    .filter((nodeModules) => isWithin(dirname(nodeModules), projectDir))
    .map((nodeModules) => join(nodeModules, packageName))
    .find((candidate) => existsSync(join(candidate, "package.json")));
  if (packageDir === undefined) return notInstalled(projectDir);

  const text = await readFile(join(packageDir, "package.json"), "utf8");
  const manifest = parseJson(text);
  const bin = manifest.parsed ? binOf(manifest.value) : undefined;
  if (bin === undefined) return notInstalled(projectDir);

  return { found: true, binPath: relative(projectDir, join(packageDir, bin)).split(sep).join("/") };
}
