import {
  Command,
  CommanderError,
  InvalidArgumentError,
  Option,
  type OutputConfiguration,
} from "@commander-js/extra-typings";

import { type CommandOutcome, failedOutcome, silentOutcome } from "./command-outcome.js";
import { describeError } from "./errors.js";
import type { Harness } from "./harness.js";
import { findHarness, supportedHarnesses } from "./harnesses/index.js";
import { defaultHookOptions, type HookOptions } from "./hook-options.js";
import { initHooks } from "./install/init-hooks.js";
import type { CreateFileLinter, LintOptions } from "./lint/file-linter.js";
import { packageName } from "./package-name.js";
import { fail, type Result, succeed } from "./result.js";
import { runHook } from "./run-hook.js";
import type { Environment } from "./tool-event.js";

export interface CommandContext {
  readonly cwd: string;
  readonly env: Environment;
  readonly readStdin: () => Promise<string>;
  readonly createLinter: CreateFileLinter;
}

interface HookValues {
  readonly harness?: readonly Harness[] | undefined;
  readonly only?: string | undefined;
  readonly maxMessages?: number | undefined;
  readonly config?: string | undefined;
  readonly suppressionsLocation?: string | undefined;
}

interface InitValues extends HookValues {
  readonly dryRun?: true | undefined;
}

const collectHarness = (
  name: string,
  previous: readonly Harness[] | undefined,
): readonly Harness[] => {
  const lookup = findHarness(name);
  if (!lookup.ok) throw new InvalidArgumentError(lookup.reason);
  const harnesses = previous ?? [];
  return harnesses.includes(lookup.value) ? harnesses : [...harnesses, lookup.value];
};

const nonEmpty =
  (option: string) =>
  (value: string): string => {
    if (value === "") throw new InvalidArgumentError(`--${option} takes a value.`);
    return value;
  };

const positiveInteger = (value: string): number => {
  if (!/^[1-9]\d*$/.test(value)) {
    throw new InvalidArgumentError("--max-messages takes a positive integer.");
  }
  return Number(value);
};

const harnessNames = Object.keys(supportedHarnesses).join(", ");

const harnessOption = (description: string) =>
  new Option("--harness <harness>", `${description} (${harnessNames})`).argParser(collectHarness);

const onlyOption = () =>
  new Option(
    "--only <rule-or-namespace>",
    "report only this rule, or the rules of this plugin namespace",
  ).argParser(nonEmpty("only"));

const maxMessagesOption = () =>
  new Option(
    "--max-messages <n>",
    `report at most this many messages (default: ${defaultHookOptions.maxMessages})`,
  ).argParser(positiveInteger);

const configOption = () =>
  new Option("--config <path>", "the ESLint config file to use").argParser(nonEmpty("config"));

const suppressionsLocationOption = () =>
  new Option("--suppressions-location <path>", "the ESLint suppressions file").argParser(
    nonEmpty("suppressions-location"),
  );

const readLintOptions = (values: HookValues): LintOptions => ({
  ...(values.config === undefined ? {} : { config: values.config }),
  ...(values.suppressionsLocation === undefined
    ? {}
    : { suppressionsLocation: values.suppressionsLocation }),
});

const readHookOptions = (values: HookValues): HookOptions => ({
  reportedRules:
    values.only === undefined
      ? defaultHookOptions.reportedRules
      : { scope: "only", ruleOrNamespace: values.only },
  maxMessages: values.maxMessages ?? defaultHookOptions.maxMessages,
  lint: readLintOptions(values),
});

function readHookArguments(values: HookValues): Result<readonly string[]> {
  const options = [
    { name: "only", value: values.only },
    { name: "max-messages", value: values.maxMessages?.toString() },
    { name: "config", value: values.config },
    { name: "suppressions-location", value: values.suppressionsLocation },
  ].flatMap(({ name, value }) => (value === undefined ? [] : [{ name, value }]));
  const unsafe = options.find(({ value }) => /[\s"'`$\\]/.test(value));
  if (unsafe !== undefined) {
    return fail(
      `init writes --${unsafe.name} into the hook's command, so its value cannot contain spaces, quotes, backslashes or $.`,
    );
  }
  return succeed(options.flatMap(({ name, value }) => [`--${name}`, value]));
}

async function init(values: InitValues, context: CommandContext): Promise<CommandOutcome> {
  const hookArguments = readHookArguments(values);
  if (!hookArguments.ok) return failedOutcome(hookArguments.reason);
  return initHooks({
    projectDir: context.cwd,
    harnesses: values.harness ?? Object.values(supportedHarnesses),
    hookArguments: hookArguments.value,
    dryRun: values.dryRun === true,
  });
}

async function hook(
  values: HookValues,
  context: CommandContext,
  usageError: (message: string) => never,
): Promise<CommandOutcome> {
  const [harness, ...otherHarnesses] = values.harness ?? [];
  if (harness === undefined || otherHarnesses.length > 0) {
    return usageError("Pass exactly one --harness.");
  }
  const stdin = await context.readStdin();
  return runHook({
    harness,
    stdin,
    env: context.env,
    options: readHookOptions(values),
    createLinter: context.createLinter,
  });
}

const collectOutput = (stdout: string[], stderr: string[]): OutputConfiguration => ({
  writeOut: (text) => stdout.push(text),
  writeErr: (text) => stderr.push(text),
  outputError: (text, write) => {
    write(`${packageName}: ${text.replace(/^error: /, "")}`);
  },
});

export async function main(
  argv: readonly string[],
  context: CommandContext,
): Promise<CommandOutcome> {
  const stdout: string[] = [];
  const stderr: string[] = [];
  let outcome = silentOutcome;

  const program = new Command()
    .name(packageName)
    .description(
      "Lint the files an agent edits with ESLint, and report what it finds to the agent.",
    )
    .exitOverride()
    .configureOutput(collectOutput(stdout, stderr))
    .showHelpAfterError(`Run ${packageName} --help for the options.`)
    .enablePositionalOptions()
    .addOption(harnessOption("the harness whose hook event arrives on stdin"))
    .addOption(onlyOption())
    .addOption(maxMessagesOption())
    .addOption(configOption())
    .addOption(suppressionsLocationOption())
    .action(async (values) => {
      outcome = await hook(values, context, (message) => program.error(message));
    });

  program
    .command("init")
    .description("Add the hook to each harness's settings in this project.")
    .addOption(harnessOption("a harness to set up; repeat for more. Default: every harness"))
    .addOption(onlyOption())
    .addOption(maxMessagesOption())
    .addOption(configOption())
    .addOption(suppressionsLocationOption())
    .addOption(new Option("--dry-run", "show what would change without writing it"))
    .action(async (values) => {
      outcome = await init(values, context);
    });

  try {
    await program.parseAsync([...argv], { from: "user" });
    return outcome;
  } catch (error) {
    if (error instanceof CommanderError) {
      return { exitCode: error.exitCode, stdout: stdout.join(""), stderr: stderr.join("") };
    }
    return failedOutcome(describeError(error));
  }
}
