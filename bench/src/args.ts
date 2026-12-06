import {
  Command as Program,
  CommanderError,
  InvalidArgumentError,
  Option,
} from "@commander-js/extra-typings";

import { DEFAULT_REPORT_OPTIONS } from "./report.js";

export const Commands = {
  Compare: "compare",
  Count: "count",
} as const;

interface CountingOptions {
  baseline: string | undefined;
  out: string | undefined;
  charactersPerToken: number;
}

export type Command = CountingOptions &
  (
    | { name: typeof Commands.Compare; a: readonly string[]; b: readonly string[] }
    | { name: typeof Commands.Count; dir: string }
  );

interface CountingOptionValues {
  baseline?: string;
  out?: string;
  charsPerToken: number;
}

type Accept = (command: Command) => void;

export type ParsedCommand =
  { ok: true; command: Command } | { ok: false; exitCode: number; output: string };

const ARGUMENT_SEPARATOR = "--";

const withoutSeparator = (args: readonly string[]): string[] =>
  args[0] === ARGUMENT_SEPARATOR ? args.slice(1) : [...args];

const collect = (value: string, previous: readonly string[] | undefined): readonly string[] => [
  ...(previous ?? []),
  value,
];

const positiveNumber = (value: string): number => {
  const number = Number(value);
  if (!Number.isFinite(number) || number <= 0) {
    throw new InvalidArgumentError("--chars-per-token needs a positive number.");
  }
  return number;
};

const baselineOption = () =>
  new Option("--baseline <dir>", "count only the comments each run added over this directory");

const charactersPerTokenOption = () =>
  new Option("--chars-per-token <n>", "characters per token when estimating tokens")
    .argParser(positiveNumber)
    .default(DEFAULT_REPORT_OPTIONS.charactersPerToken);

const countingOptionsOf = (values: CountingOptionValues): CountingOptions => ({
  baseline: values.baseline,
  out: values.out,
  charactersPerToken: values.charsPerToken,
});

const defineCompare = (program: Program, accept: Accept) =>
  program
    .command(Commands.Compare)
    .description("Compare the comments added in two arms' runs.")
    .addOption(
      new Option("--a <dir>", "a run of arm A; repeat for more")
        .argParser(collect)
        .makeOptionMandatory(),
    )
    .addOption(
      new Option("--b <dir>", "a run of arm B; repeat for more")
        .argParser(collect)
        .makeOptionMandatory(),
    )
    .addOption(baselineOption())
    .addOption(new Option("--out <dir>", "write report.md and runs.csv here instead of stdout"))
    .addOption(charactersPerTokenOption())
    .action(({ a, b, ...values }) => {
      accept({ name: Commands.Compare, a, b, ...countingOptionsOf(values) });
    });

const defineCount = (program: Program, accept: Accept) =>
  program
    .command(Commands.Count)
    .description("Count one run's comments as JSON for github-action-benchmark.")
    .argument("<dir>", "the run to count")
    .addOption(baselineOption())
    .addOption(new Option("--out <file>", "write the JSON here instead of stdout"))
    .addOption(charactersPerTokenOption())
    .action((dir, values) => {
      accept({ name: Commands.Count, dir, ...countingOptionsOf(values) });
    });

const createProgram = (output: string[], accept: Accept): Program => {
  const program = new Program()
    .name("bench")
    .exitOverride()
    .configureOutput({
      writeOut: (text) => output.push(text),
      writeErr: (text) => output.push(text),
      outputError: (text, write) => {
        write(text.replace(/^error: /, ""));
      },
    })
    .showHelpAfterError("Run with --help for the options.");
  defineCompare(program, accept);
  defineCount(program, accept);
  return program;
};

export function parseCommand(argv: readonly string[]): ParsedCommand {
  const output: string[] = [];
  let parsed: Command | undefined;
  const program = createProgram(output, (command) => {
    parsed = command;
  });
  const [name, ...rest] = argv;
  try {
    program.parse(name === undefined ? [] : [name, ...withoutSeparator(rest)], { from: "user" });
  } catch (error) {
    if (error instanceof CommanderError) {
      return { ok: false, exitCode: error.exitCode, output: output.join("") };
    }
    throw error;
  }
  return parsed === undefined
    ? { ok: false, exitCode: 1, output: program.helpInformation() }
    : { ok: true, command: parsed };
}
