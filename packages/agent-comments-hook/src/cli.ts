import { parseArgs } from "node:util";

import { type CommandOutcome, failedOutcome } from "./command-outcome.js";
import type { Harness } from "./harness.js";
import { findHarness, supportedHarnesses } from "./harnesses/index.js";
import { defaultHookOptions, type HookOptions, type ReportedRules } from "./hook-options.js";
import { initHooks } from "./install/init-hooks.js";
import { describeError } from "./json.js";
import type { CreateFileLinter } from "./lint/file-linter.js";
import { runHook } from "./run-hook.js";

export interface CommandContext {
  readonly cwd: string;
  readonly readStdin: () => Promise<string>;
  readonly createLinter: CreateFileLinter;
}

export const usage = [
  "Usage:",
  "  agent-comments-hook --harness <claude|gemini> [--only <plugin>]... [--all]",
  "                      [--max-messages <n>] [--extensions <.js,.ts,...>]",
  "  agent-comments-hook init [--harness <claude|gemini>]... [--dry-run]",
].join("\n");

const argumentOptions = {
  harness: { type: "string", multiple: true },
  only: { type: "string", multiple: true },
  all: { type: "boolean" },
  "max-messages": { type: "string" },
  extensions: { type: "string" },
  "dry-run": { type: "boolean" },
  help: { type: "boolean" },
} as const;

type HarnessesLookup =
  | { readonly found: true; readonly harnesses: readonly Harness[] }
  | { readonly found: false; readonly reason: string };

function findHarnesses(names: readonly string[]): HarnessesLookup {
  const lookups = names.map(findHarness);
  const missing = lookups.find((lookup) => !lookup.found);
  if (missing !== undefined && !missing.found) return missing;
  return {
    found: true,
    harnesses: lookups.flatMap((lookup) => (lookup.found ? [lookup.harness] : [])),
  };
}

function readMaxMessages(value: string | undefined): number | undefined {
  if (value === undefined) return defaultHookOptions.maxMessages;
  const count = Number(value);
  return Number.isInteger(count) && count > 0 ? count : undefined;
}

function readReportedRules(all: boolean | undefined, only: string[] | undefined): ReportedRules {
  if (all === true) return { scope: "all" };
  if (only === undefined) return defaultHookOptions.reportedRules;
  return { scope: "plugins", plugins: only };
}

const readExtensions = (value: string | undefined): readonly string[] =>
  value === undefined
    ? defaultHookOptions.extensions
    : value
        .split(",")
        .map((extension) => extension.trim())
        .filter((extension) => extension !== "")
        .map((extension) => (extension.startsWith(".") ? extension : `.${extension}`));

const parseArgumentsStrictly = (argv: readonly string[]) =>
  parseArgs({ args: [...argv], options: argumentOptions, allowPositionals: true });

type ParsedArguments =
  | { readonly parsed: true; readonly arguments: ReturnType<typeof parseArgumentsStrictly> }
  | { readonly parsed: false; readonly reason: string };

function parseArguments(argv: readonly string[]): ParsedArguments {
  try {
    return { parsed: true, arguments: parseArgumentsStrictly(argv) };
  } catch (error) {
    return { parsed: false, reason: describeError(error) };
  }
}

const usageFailure = (reason: string): CommandOutcome => failedOutcome(`${reason}\n${usage}`);

export async function main(
  argv: readonly string[],
  context: CommandContext,
): Promise<CommandOutcome> {
  const parsed = parseArguments(argv);
  if (!parsed.parsed) return usageFailure(parsed.reason);
  const { values, positionals } = parsed.arguments;
  if (values.help === true) return { exitCode: 0, stdout: `${usage}\n`, stderr: "" };

  const [command, ...extra] = positionals;
  if (extra.length > 0 || (command !== undefined && command !== "init")) {
    return usageFailure(`Unexpected argument "${positionals.join(" ")}".`);
  }

  if (command === "init") {
    const names = values.harness ?? Object.keys(supportedHarnesses);
    const lookup = findHarnesses(names);
    if (!lookup.found) return failedOutcome(lookup.reason);
    return initHooks({
      cwd: context.cwd,
      harnesses: lookup.harnesses,
      dryRun: values["dry-run"] === true,
    });
  }

  const [harnessName, ...otherHarnesses] = values.harness ?? [];
  if (harnessName === undefined || otherHarnesses.length > 0) {
    return usageFailure("Pass exactly one --harness.");
  }
  const lookup = findHarness(harnessName);
  if (!lookup.found) return failedOutcome(lookup.reason);

  const maxMessages = readMaxMessages(values["max-messages"]);
  if (maxMessages === undefined) return usageFailure("--max-messages takes a positive integer.");

  const options: HookOptions = {
    extensions: readExtensions(values.extensions),
    reportedRules: readReportedRules(values.all, values.only),
    maxMessages,
  };
  const stdin = await context.readStdin();
  return runHook({ harness: lookup.harness, stdin, options, createLinter: context.createLinter });
}
