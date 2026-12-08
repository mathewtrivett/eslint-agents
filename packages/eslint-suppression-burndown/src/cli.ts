import { Command, CommanderError, Option } from "@commander-js/extra-typings";

import {
  compareCounts,
  type Point,
  type Row,
  type SortOrder,
  SortOrders,
  seriesOf,
} from "./burndown.js";
import type { Revision } from "./git.js";
import type { SuppressionHistory } from "./history.js";
import { type Burndown, formatBenchmark, formatJson, formatMarkdown } from "./report.js";
import {
  type Counts,
  countSuppressions,
  type Grouping,
  Groupings,
  parseList,
  parseSuppressions,
  type Selection,
} from "./suppressions.js";

export interface CommandContext {
  readonly history: SuppressionHistory;
  readonly now: () => Date;
}

export interface CommandOutcome {
  readonly exitCode: number;
  readonly stdout: string;
  readonly stderr: string;
}

const NAME = "eslint-suppression-burndown";

const Formats = { Markdown: "markdown", Json: "json", Benchmark: "benchmark" } as const;

const Rows = { All: "all", Changed: "changed", None: "none" } as const;

type Rows = (typeof Rows)[keyof typeof Rows];

const DEFAULT_SUPPRESSIONS_LOCATION = "eslint-suppressions.json";

const ISO_DATE = /^\d{4}-\d{2}-\d{2}(T.*)?$/;

type From =
  | { kind: "first-commit" }
  | { kind: "date"; date: string }
  | { kind: "revision"; revision: string };

interface Options {
  from: From;
  selection: Selection;
  grouping: Grouping;
  order: SortOrder;
  rows: Rows;
  location: string;
}

const collect = (value: string, previous: readonly string[]): readonly string[] => [
  ...previous,
  value,
];

const collectList = (value: string, previous: readonly string[]): readonly string[] => [
  ...previous,
  ...parseList(value),
];

const NONE: readonly string[] = [];

const groupingOption = () =>
  new Option("--by <grouping>", "group the counts by rule, by plugin or by file")
    .choices(Object.values(Groupings))
    .default(Groupings.Rule);

const createProgram = () =>
  new Command()
    .name(NAME)
    .description(
      "Show ESLint's bulk suppressions going down over time, from the suppressions file's git history.",
    )
    .addOption(
      new Option(
        "--from <date|revision>",
        "compare with a date (YYYY-MM-DD), or with the merge base of a branch, tag or commit and HEAD (default: the file's first commit)",
      ),
    )
    .addOption(
      new Option(
        "--rules <rule-or-prefix/>",
        "count only these rules; an entry that ends in / is a plugin prefix. Repeat or separate with commas",
      )
        .argParser(collectList)
        .default(NONE, "every rule"),
    )
    .addOption(
      new Option("--files <glob>", "count only files that match. Repeat for more")
        .argParser(collect)
        .default(NONE, "every file"),
    )
    .addOption(groupingOption())
    .addOption(
      new Option("--sort <order>", "sort rows by change, biggest drop first, or by count now")
        .choices(Object.values(SortOrders))
        .default(SortOrders.Change),
    )
    .addOption(new Option("--changed", "show only the rows that changed"))
    .addOption(new Option("--total-only", "show only the total, with no rows"))
    .addOption(
      new Option("--suppressions-location <path>", "the suppressions file").default(
        DEFAULT_SUPPRESSIONS_LOCATION,
      ),
    )
    .addOption(
      new Option(
        "--format <format>",
        "markdown, JSON, or the counts now for github-action-benchmark",
      )
        .choices(Object.values(Formats))
        .default(Formats.Markdown),
    )
    .showHelpAfterError(`Run ${NAME} --help for the options.`);

type Program = ReturnType<typeof createProgram>;

function fromOf(program: Program, value: string | undefined): From {
  if (value === undefined) return { kind: "first-commit" };
  if (!ISO_DATE.test(value)) return { kind: "revision", revision: value };
  if (Number.isNaN(Date.parse(value))) {
    return program.error(`--from ${value} looks like a date but is not one.`);
  }
  return { kind: "date", date: new Date(value).toISOString() };
}

function rowsOf(program: Program): Rows {
  const values = program.opts();
  if (values.changed === true && values.totalOnly === true) {
    program.error("--total-only shows no rows, so it takes no --changed.");
  }
  if (values.format === Formats.Benchmark && values.changed === true) {
    program.error("--format benchmark gives the counts now, so it takes no --changed.");
  }
  if (values.totalOnly === true) return Rows.None;
  return values.changed === true ? Rows.Changed : Rows.All;
}

const ROW_FILTERS: Record<Rows, (row: Row) => boolean> = {
  [Rows.All]: () => true,
  [Rows.Changed]: (row) => row.change !== 0,
  [Rows.None]: () => false,
};

function readOptions(program: Program): Options {
  const values = program.opts();
  return {
    from: fromOf(program, values.from),
    selection: { rules: values.rules, files: values.files },
    grouping: values.by,
    order: values.sort,
    rows: rowsOf(program),
    location: values.suppressionsLocation,
  };
}

const NO_COUNTS: Counts = new Map();

const countsOf = (text: string | undefined, source: string, options: Options): Counts =>
  text === undefined
    ? NO_COUNTS
    : countSuppressions(parseSuppressions(text, source), options.selection, options.grouping);

const currentCounts = (options: Options, context: CommandContext): Counts =>
  countsOf(context.history.readCurrent(options.location), options.location, options);

const countsAtCommit =
  (options: Options, context: CommandContext) =>
  (commit: string): Counts =>
    countsOf(
      context.history.readAt(commit, options.location),
      `${options.location} at ${commit.slice(0, 7)}`,
      options,
    );

interface Span {
  start: Point | undefined;
  revision?: string;
  changes: readonly Point[];
}

function spanOf(
  options: Options,
  history: SuppressionHistory,
  countsAt: (commit: string) => Counts,
): Span {
  const { from, location } = options;
  const pointAt = (revision: Revision): Point => ({
    date: revision.date,
    commit: revision.commit,
    counts: countsAt(revision.commit),
  });
  if (from.kind === "revision") {
    const base = history.mergeBase(from.revision);
    return {
      start: pointAt(base),
      revision: from.revision,
      changes: history.changesAfter(location, base.commit).map(pointAt),
    };
  }
  if (from.kind === "date") {
    const before = history.lastChangeBefore(location, from.date);
    return {
      start: {
        date: from.date,
        counts: before === undefined ? NO_COUNTS : countsAt(before.commit),
      },
      changes: history.changes(location, from.date).map(pointAt),
    };
  }
  const [first, ...rest] = history.changes(location, undefined);
  return { start: first === undefined ? undefined : pointAt(first), changes: rest.map(pointAt) };
}

const namesOf = (points: readonly (Point | undefined)[]): string[] =>
  points.flatMap((point) => (point === undefined ? [] : [...point.counts.keys()]));

function finishedNames(options: Options, context: CommandContext): string[] {
  const countsAt = countsAtCommit(options, context);
  const previous = context.history.changes(options.location, undefined).at(-2);
  const previousNames = previous === undefined ? [] : [...countsAt(previous.commit).keys()];
  if (options.from.kind === "first-commit") return previousNames;
  const span = spanOf(options, context.history, countsAt);
  return [...previousNames, ...namesOf([span.start, ...span.changes])];
}

function benchmarkCounts(options: Options, context: CommandContext): Counts {
  const now = currentCounts(options, context);
  if (options.rows === Rows.None) return now;
  const finished = finishedNames(options, context)
    .filter((name) => !now.has(name))
    .map((name): [string, number] => [name, 0]);
  return new Map([...finished, ...now]);
}

function burndownOf(options: Options, context: CommandContext): Burndown {
  const countsAt = countsAtCommit(options, context);
  const now: Point = { date: context.now().toISOString(), counts: currentCounts(options, context) };
  const span = spanOf(options, context.history, countsAt);
  const start = span.start ?? now;
  const comparison = compareCounts(start.counts, now.counts, options.order);
  return {
    grouping: options.grouping,
    selection: options.selection,
    from: {
      date: start.date,
      ...(span.revision === undefined ? {} : { revision: span.revision }),
      ...(start.commit === undefined ? {} : { commit: start.commit }),
    },
    to: now.date,
    comparison: { ...comparison, rows: comparison.rows.filter(ROW_FILTERS[options.rows]) },
    series: seriesOf(span.start === undefined ? [now] : [start, ...span.changes, now]),
  };
}

const messageOf = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

export function main(argv: readonly string[], context: CommandContext): CommandOutcome {
  const stdout: string[] = [];
  const stderr: string[] = [];
  const program = createProgram()
    .exitOverride()
    .configureOutput({
      writeOut: (text) => stdout.push(text),
      writeErr: (text) => stderr.push(text),
      outputError: (text, write) => {
        write(`${NAME}: ${text.replace(/^error: /, "")}`);
      },
    });
  try {
    program.parse([...argv], { from: "user" });
    const options = readOptions(program);
    const { format } = program.opts();
    const output =
      format === Formats.Benchmark
        ? formatBenchmark(benchmarkCounts(options, context), {
            rows: options.rows !== Rows.None,
          })
        : (format === Formats.Json ? formatJson : formatMarkdown)(burndownOf(options, context));
    return { exitCode: 0, stdout: output, stderr: "" };
  } catch (error) {
    if (error instanceof CommanderError) {
      return { exitCode: error.exitCode, stdout: stdout.join(""), stderr: stderr.join("") };
    }
    return { exitCode: 1, stdout: "", stderr: `${NAME}: ${messageOf(error)}\n` };
  }
}
