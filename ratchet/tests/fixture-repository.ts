import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

const require = createRequire(import.meta.url);

const packageDirectory = (name: string): string => dirname(require.resolve(`${name}/package.json`));

const ESLINT_CONFIG = `import agentComments from "eslint-plugin-agent-comments";

export default [
  {
    files: ["**/*.js"],
    plugins: { "agent-comments": agentComments },
    rules: { "agent-comments/no-comments": "error", "no-console": "error" },
  },
];
`;

export interface FixtureRepository {
  directory: string;
  write(path: string, content: string): void;
  read(path: string): string;
  eslint(...args: string[]): number;
  commit(message: string): string;
  remove(): void;
}

function run(command: string, args: readonly string[], cwd: string) {
  const result = spawnSync(command, args, { cwd, encoding: "utf8" });
  if (result.error) {
    throw result.error;
  }
  return result;
}

function git(cwd: string, ...args: string[]): string {
  const result = run("git", args, cwd);
  if (result.status !== 0) {
    throw new Error(`git ${args.join(" ")} failed: ${result.stderr}`);
  }
  return result.stdout.trim();
}

export function createFixtureRepository(): FixtureRepository {
  const directory = mkdtempSync(join(tmpdir(), "eslint-ratchet-fixture-"));
  mkdirSync(join(directory, "node_modules"));
  symlinkSync(packageDirectory("eslint"), join(directory, "node_modules", "eslint"), "dir");
  symlinkSync(
    packageDirectory("eslint-plugin-agent-comments"),
    join(directory, "node_modules", "eslint-plugin-agent-comments"),
    "dir",
  );
  writeFileSync(join(directory, "package.json"), '{ "private": true, "type": "module" }\n');
  writeFileSync(join(directory, "eslint.config.js"), ESLINT_CONFIG);
  writeFileSync(join(directory, ".gitignore"), "node_modules/\n");
  git(directory, "init", "--quiet", "--initial-branch=main");
  git(directory, "config", "user.email", "fixture@example.test");
  git(directory, "config", "user.name", "Fixture");
  git(directory, "config", "commit.gpgsign", "false");

  const eslintBin = join(packageDirectory("eslint"), "bin", "eslint.js");

  return {
    directory,
    write(path, content) {
      mkdirSync(dirname(join(directory, path)), { recursive: true });
      writeFileSync(join(directory, path), content);
    },
    read: (path) => readFileSync(join(directory, path), "utf8"),
    eslint: (...args) => run(process.execPath, [eslintBin, ...args], directory).status ?? 1,
    commit(message) {
      git(directory, "add", "--all");
      git(directory, "commit", "--quiet", "--message", message);
      return git(directory, "rev-parse", "HEAD");
    },
    remove: () => rmSync(directory, { recursive: true, force: true }),
  };
}
