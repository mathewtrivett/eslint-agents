import type { Harness } from "../harness.js";
import { claudeCode } from "./claude-code.js";
import { geminiCli } from "./gemini-cli.js";

export const supportedHarnesses = { claude: claudeCode, gemini: geminiCli } as const;

export type HarnessLookup =
  | { readonly found: true; readonly harness: Harness }
  | { readonly found: false; readonly reason: string };

const supportedNames = Object.keys(supportedHarnesses).join(", ");

const isSupported = (name: string): name is keyof typeof supportedHarnesses =>
  Object.hasOwn(supportedHarnesses, name);

export function findHarness(name: string): HarnessLookup {
  if (isSupported(name)) return { found: true, harness: supportedHarnesses[name] };
  return {
    found: false,
    reason: `--harness ${name} is not supported yet. Supported harnesses: ${supportedNames}.`,
  };
}
