import { mkdir, mkdtemp, readFile, realpath, rm, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { afterEach } from "vitest";

import { isRecord } from "../src/json.js";

const pluginUrl = pathToFileURL(
  createRequire(import.meta.url).resolve("eslint-plugin-agent-comments"),
).href;

export const eslintConfig = [
  `import agentComments from ${JSON.stringify(pluginUrl)};`,
  "export default [",
  '  { ignores: ["generated/**"] },',
  "  {",
  '    files: ["**/*.js"],',
  '    plugins: { "agent-comments": agentComments },',
  "    rules: {",
  '      "agent-comments/no-comments": "error",',
  '      "no-unused-vars": "warn",',
  '      "no-var": "error",',
  "    },",
  "  },",
  "];",
].join("\n");

const createdProjects: string[] = [];

afterEach(async () => {
  const projects = createdProjects.splice(0);
  await Promise.all(projects.map((project) => rm(project, { recursive: true, force: true })));
});

export async function createFixtureProject(
  files: Readonly<Record<string, string>> = {},
): Promise<string> {
  const project = await realpath(await mkdtemp(join(tmpdir(), "eslint-agents-hook-")));
  createdProjects.push(project);
  const contents = { "eslint.config.js": eslintConfig, ...files };
  await Promise.all(
    Object.entries(contents).map(async ([path, content]) => {
      const target = join(project, path);
      await mkdir(dirname(target), { recursive: true });
      await writeFile(target, content);
    }),
  );
  return project;
}

const fixturesDirectory = join(dirname(fileURLToPath(import.meta.url)), "fixtures");

export async function readHookEvent(
  name: string,
  cwd: string,
  toolInput: Readonly<Record<string, unknown>>,
): Promise<string> {
  const text = await readFile(join(fixturesDirectory, name), "utf8");
  const parsed: unknown = JSON.parse(text);
  const event = isRecord(parsed) ? parsed : {};
  const recorded = isRecord(event.tool_input) ? event.tool_input : {};
  return JSON.stringify({ ...event, cwd, tool_input: { ...recorded, ...toolInput } });
}
