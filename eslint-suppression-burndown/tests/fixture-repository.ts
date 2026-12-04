import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

const require = createRequire(import.meta.url);

export const ESLINT_PACKAGES = ["eslint", "eslint-v9"] as const;

export type EslintPackage = (typeof ESLINT_PACKAGES)[number];

const packageDirectory = (name: string): string => dirname(require.resolve(`${name}/package.json`));

export const eslintVersion = (eslintPackage: EslintPackage): string =>
  JSON.parse(readFileSync(join(packageDirectory(eslintPackage), "package.json"), "utf8")).version;

const ESLINT_CONFIG = `import agentComments from "eslint-plugin-agent-comments";

export default [
  {
    files: ["**/*.js"],
    plugins: { "agent-comments": agentComments },
    rules: { "agent-comments/no-comments": "error", "no-console": "error" },
  },
];
`;

export interface FixtureOptions {
  eslintPackage: EslintPackage;
  projectDirectory?: string;
}

export interface FixtureRepository {
  root: string;
  project: string;
  write(path: string, content: string): void;
  read(path: string): string;
  eslint(...args: string[]): number;
  git(...args: string[]): string;
  commit(message: string): string;
  shallowClone(branch: string): FixtureRepository;
  remove(): void;
}

function run(command: string, args: readonly string[], cwd: string) {
  const result = spawnSync(command, args, { cwd, encoding: "utf8" });
  if (result.error) {
    throw result.error;
  }
  return result;
}

function runGit(cwd: string, args: readonly string[]): string {
  const result = run("git", args, cwd);
  if (result.status !== 0) {
    throw new Error(`git ${args.join(" ")} failed: ${result.stderr}`);
  }
  return result.stdout.trim();
}

function linkPackages(project: string, eslintPackage: EslintPackage): void {
  mkdirSync(join(project, "node_modules"), { recursive: true });
  symlinkSync(packageDirectory(eslintPackage), join(project, "node_modules", "eslint"), "dir");
  symlinkSync(
    packageDirectory("eslint-plugin-agent-comments"),
    join(project, "node_modules", "eslint-plugin-agent-comments"),
    "dir",
  );
}

function configureGit(root: string): void {
  runGit(root, ["config", "user.email", "fixture@example.test"]);
  runGit(root, ["config", "user.name", "Fixture"]);
  runGit(root, ["config", "commit.gpgsign", "false"]);
}

function openFixture(root: string, options: FixtureOptions): FixtureRepository {
  const project = join(root, options.projectDirectory ?? ".");
  const eslintBin = join(packageDirectory(options.eslintPackage), "bin", "eslint.js");
  const git = (...args: string[]) => runGit(root, args);
  return {
    root,
    project,
    write(path, content) {
      mkdirSync(dirname(join(project, path)), { recursive: true });
      writeFileSync(join(project, path), content);
    },
    read: (path) => readFileSync(join(project, path), "utf8"),
    eslint: (...args) => run(process.execPath, [eslintBin, ...args], project).status ?? 1,
    git,
    commit(message) {
      git("add", "--all");
      git("commit", "--quiet", "--message", message);
      return git("rev-parse", "HEAD");
    },
    shallowClone(branch) {
      const cloneRoot = mkdtempSync(join(tmpdir(), "eslint-suppression-burndown-clone-"));
      runGit(cloneRoot, [
        "clone",
        "--quiet",
        "--depth=1",
        "--branch",
        branch,
        `file://${root}`,
        ".",
      ]);
      configureGit(cloneRoot);
      const clone = openFixture(cloneRoot, options);
      linkPackages(clone.project, options.eslintPackage);
      return clone;
    },
    remove: () => rmSync(root, { recursive: true, force: true }),
  };
}

export function createFixtureRepository(options: FixtureOptions): FixtureRepository {
  const root = mkdtempSync(join(tmpdir(), "eslint-suppression-burndown-fixture-"));
  runGit(root, ["init", "--quiet", "--initial-branch=main"]);
  configureGit(root);
  writeFileSync(join(root, ".gitignore"), "node_modules/\n");
  const fixture = openFixture(root, options);
  fixture.write("package.json", '{ "private": true, "type": "module" }\n');
  fixture.write("eslint.config.js", ESLINT_CONFIG);
  linkPackages(fixture.project, options.eslintPackage);
  return fixture;
}
