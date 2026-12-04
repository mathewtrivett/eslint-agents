import { parseArgs } from "node:util";

import { type CommandOutcome, failedOutcome } from "./command-outcome.js";
import { describeError } from "./errors.js";
import type { Harness } from "./harness.js";
import { findHarness, supportedHarnesses } from "./harnesses/index.js";
import { defaultHookOptions, type HookOptions, type ReportedRules } from "./hook-options.js";
import { initHooks } from "./install/init-hooks.js";
import type { CreateFileLinter, LintOptions } from "./lint/file-linter.js";
import { fail, type Result, succeed } from "./result.js";
import { runHook } from "./run-hook.js";
import type { Environment } from "./tool-event.js";

export interface CommandContext {
  readonly cwd: string;
  readonly env: Environment;
  readonly readStdin: () => Promise<string>;
  readonly createLinter: CreateFileLinter;
}

export const usage = [
  "Usage:",
  "  eslint-agents-hook --harness <claude|gemini> [--only <rule-or-namespace>]",
  "                     [--max-messages <n>] [--config <path>]",
  "                     [--suppressions-location <path>]",
  "  eslint-agents-hook init [--harness <claude|gemini>]... [--dry-run]",
].join("\n");

const argumentOptions = {
  harness: { type: "string", multiple: true },
  only: { type: "string" },
  "max-messages": { type: "string" },
  config: { type: "string" },
  "suppressions-location": { type: "string" },
  "dry-run": { type: "boolean" },
  help: { type: "boolean" },
} as const;

type OptionName = keyof typeof argumentOptions;

const commandOptions = {
  hook: ["harness", "only", "max-messages", "config", "suppressions-location", "help"],
  init: ["harness", "dry-run", "help"],
} as const satisfies Record<string, readonly OptionName[]>;

const parseArgumentsStrictly = (argv: readonly string[]) =>
  parseArgs({ args: [...argv], options: argumentOptions, allowPositionals: true });

type ParsedArguments = ReturnType<typeof parseArgumentsStrictly>;

function parseArguments(argv: readonly string[]): Result<ParsedArguments> {
  try {
    return succeed(parseArgumentsStrictly(argv));
  } catch (error) {
    return fail(describeError(error));
  }
}

function unexpectedOption(
  values: ParsedArguments["values"],
  allowed: readonly OptionName[],
): string | undefined {
  return Object.keys(values).find((option) => !allowed.some((name) => name === option));
}

function findHarnesses(names: readonly string[]): Result<readonly Harness[]> {
  const lookups = names.map(findHarness);
  const failed = lookups.find((lookup) => !lookup.ok);
  if (failed !== undefined && !failed.ok) return fail(failed.reason);
  return succeed(lookups.flatMap((lookup) => (lookup.ok ? [lookup.value] : [])));
}

function readMaxMessages(value: string | undefined): Result<number> {
  if (value === undefined) return succeed(defaultHookOptions.maxMessages);
  return /^[1-9]\d*$/.test(value)
    ? succeed(Number(value))
    : fail("--max-messages takes a positive integer.");
}

const readReportedRules = (only: string | undefined): ReportedRules =>
  only === undefined ? defaultHookOptions.reportedRules : { scope: "only", ruleOrNamespace: only };

const readLintOptions = (values: ParsedArguments["values"]): LintOptions => {
  const config = values.config;
  const suppressionsLocation = values["suppressions-location"];
  return {
    ...(config === undefined ? {} : { config }),
    ...(suppressionsLocation === undefined ? {} : { suppressionsLocation }),
  };
};

const usageFailure = (reason: string): CommandOutcome => failedOutcome(`${reason}\n${usage}`);

async function init(
  values: ParsedArguments["values"],
  context: CommandContext,
): Promise<CommandOutcome> {
  const lookup = findHarnesses(values.harness ?? Object.keys(supportedHarnesses));
  if (!lookup.ok) return failedOutcome(lookup.reason);
  return initHooks({
    projectDir: context.cwd,
    harnesses: lookup.value,
    dryRun: values["dry-run"] === true,
  });
}

async function hook(
  values: ParsedArguments["values"],
  context: CommandContext,
): Promise<CommandOutcome> {
  const [harnessName, ...otherHarnesses] = values.harness ?? [];
  if (harnessName === undefined || otherHarnesses.length > 0) {
    return usageFailure("Pass exactly one --harness.");
  }
  const lookup = findHarness(harnessName);
  if (!lookup.ok) return failedOutcome(lookup.reason);

  const maxMessages = readMaxMessages(values["max-messages"]);
  if (!maxMessages.ok) return usageFailure(maxMessages.reason);

  const options: HookOptions = {
    reportedRules: readReportedRules(values.only),
    maxMessages: maxMessages.value,
    lint: readLintOptions(values),
  };
  const stdin = await context.readStdin();
  return runHook({
    harness: lookup.value,
    stdin,
    env: context.env,
    options,
    createLinter: context.createLinter,
  });
}

export async function main(
  argv: readonly string[],
  context: CommandContext,
): Promise<CommandOutcome> {
  const parsed = parseArguments(argv);
  if (!parsed.ok) return usageFailure(parsed.reason);
  const { values, positionals } = parsed.value;
  if (values.help === true) return { exitCode: 0, stdout: `${usage}\n`, stderr: "" };

  const [positional, ...extra] = positionals;
  if (extra.length > 0 || (positional !== undefined && positional !== "init")) {
    return usageFailure(`Unexpected argument "${positionals.join(" ")}".`);
  }
  const command = positional ?? "hook";

  const unexpected = unexpectedOption(values, commandOptions[command]);
  if (unexpected !== undefined) {
    const commandName = command === "init" ? "init" : "the hook";
    return usageFailure(`--${unexpected} does not apply to ${commandName}.`);
  }

  return command === "init" ? init(values, context) : hook(values, context);
}
