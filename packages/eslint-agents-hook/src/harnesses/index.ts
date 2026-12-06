import type { Harness } from "../harness.js";
import { fail, type Result, succeed } from "../result.js";
import { claudeCode } from "./claude-code.js";
import { codex } from "./codex.js";
import { geminiCli } from "./gemini-cli.js";

export const supportedHarnesses = { claude: claudeCode, codex, gemini: geminiCli } as const;

const supportedNames = Object.keys(supportedHarnesses).join(", ");

const isSupported = (name: string): name is keyof typeof supportedHarnesses =>
  Object.hasOwn(supportedHarnesses, name);

export const findHarness = (name: string): Result<Harness> =>
  isSupported(name)
    ? succeed(supportedHarnesses[name])
    : fail(`--harness ${name} is not supported yet. Supported harnesses: ${supportedNames}.`);
