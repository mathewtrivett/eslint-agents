#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import console from "node:console";
import { relative } from "node:path";
import process from "node:process";

import { Command } from "commander";

const program = new Command()
  .name("pnpm publish:new")
  .description(
    "Publish the workspace's public packages that are not on npm yet, so each can get a trusted publisher before the release workflow publishes it.",
  )
  .option("--publish", "build and publish them; without it, only list them")
  .option("--otp <code>", "a one-time password from your authenticator, if npm asks for one")
  .parse();

const { publish, otp } = program.opts();

function run(command, args, options = {}) {
  const result = spawnSync(command, args, { encoding: "utf8", ...options });
  if (result.error !== undefined) throw result.error;
  return result;
}

function workspacePackages() {
  const result = run("pnpm", ["ls", "--recursive", "--depth", "-1", "--json"]);
  if (result.status !== 0) throw new Error(`pnpm ls failed:\n${result.stderr}`);
  return JSON.parse(result.stdout).filter((pkg) => pkg.private !== true);
}

function isOnNpm(name) {
  const result = run("npm", ["view", name, "name"]);
  if (result.status === 0) return true;
  if (/E404/.test(result.stderr)) return false;
  throw new Error(`npm view ${name} failed:\n${result.stderr}`);
}

const newPackages = workspacePackages().filter((pkg) => !isOnNpm(pkg.name));

if (newPackages.length === 0) {
  console.log("Every public package is on npm.");
  process.exit(0);
}

console.log("Not on npm yet:");
for (const pkg of newPackages) {
  console.log(`  ${pkg.name}@${pkg.version} (${relative(process.cwd(), pkg.path)})`);
}

if (publish !== true) {
  console.log("\nRun `pnpm publish:new --publish` to build and publish them.");
  process.exit(0);
}

const build = run(
  "pnpm",
  ["turbo", "run", "build", ...newPackages.map((pkg) => `--filter=${pkg.name}`)],
  { stdio: "inherit" },
);
if (build.status !== 0) process.exit(build.status ?? 1);

for (const pkg of newPackages) {
  const published = run(
    "pnpm",
    [
      "publish",
      "--access",
      "public",
      "--no-git-checks",
      ...(otp === undefined ? [] : ["--otp", otp]),
    ],
    { cwd: pkg.path, stdio: "inherit" },
  );
  if (published.status !== 0) process.exit(published.status ?? 1);
}

console.log("\nNext, add a trusted publisher to each package on npmjs.com:");
for (const pkg of newPackages) {
  console.log(`  https://www.npmjs.com/package/${pkg.name}/access`);
}
console.log("Choose GitHub Actions, then mathewtrivett/eslint-agents and release.yml.");
