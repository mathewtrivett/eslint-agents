import { parseArgs } from "node:util";

import { compareCounts, type Point, sampleTotals } from "./burndown.js";
import type { SuppressionHistory } from "./history.js";
import { type Burndown, formatBenchmark, formatJson, formatMarkdown } from "./report.js";
import { fail, type Result, succeed } from "./result.js";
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

export const usage = [
  "Usage: eslint-suppression-burndown [--since <date> | --base <revision>] [options]",
  "",
  "  --since <date>                      Start the trend at this date. Default: the file's first commit",
  "  --base <revision>                   A branch, tag or commit. Compare the working tree with its merge base with HEAD",
  "  --rules <rule-or-prefix/>           Count only these rules. Repeat or separate with commas",
  "  --files <glob>                      Count only files that match. Repeat for more",
  "  --by <rule|file>                    Group the counts by rule or by file. Default: rule",
  "  --suppressions-location <path>      The suppressions file. Default: eslint-suppressions.json",
  "  --format <markdown|json|benchmark>  Default: markdown. benchmark gives the counts now for github-action-benchmark",
].join("\n");

const Formats = { Markdown: "markdown", Json: "json", Benchmark: "benchmark" } as const;

type Format = (typeof Formats)[keyof typeof Formats];

const DEFAULT_SUPPRESSIONS_LOCATION = "eslint-suppressions.json";

const SERIES_SAMPLES = 20;

const argumentOptions = {
  since: { type: "string" },
  base: { type: "string" },
  rules: { type: "string", multiple: true },
  files: { type: "string", multiple: true },
  by: { type: "string" },
  "suppressions-location": { type: "string" },
  format: { type: "string" },
  help: { type: "boolean" },
} as const;

interface Options {
  mode: { kind: "trend"; since: string | undefined } | { kind: "branch"; base: string };
  selection: Selection;
  grouping: Grouping;
  location: string;
  format: Format;
}

const oneOf = <Value extends string>(
  values: readonly Value[],
  value: string | undefined,
  fallback: Value,
  option: string,
): Result<Value> => {
  if (value === undefined) return succeed(fallback);
  const found = values.find((each) => each === value);
  const choices = `${values.slice(0, -1).join(", ")} or ${values.at(-1) ?? ""}`;
  return found === undefined ? fail(`--${option} takes ${choices}.`) : succeed(found);
};

function readOptions(argv: readonly string[]): Result<Options | "help"> {
  let parsed;
  try {
    parsed = parseArgs({ args: [...argv], options: argumentOptions, allowPositionals: false });
  } catch (error) {
    return fail(error instanceof Error ? error.message : String(error));
  }
  const { values } = parsed;
  if (values.help === true) return succeed("help");
  if (values.since !== undefined && values.base !== undefined) {
    return fail("Pass --since or --base, not both.");
  }
  if (values.since !== undefined && Number.isNaN(Date.parse(values.since))) {
    return fail(`--since takes a date, such as 2026-10-01. Got "${values.since}".`);
  }
  const grouping = oneOf(Object.values(Groupings), values.by, Groupings.Rule, "by");
  if (!grouping.ok) return fail(grouping.reason);
  const format = oneOf(Object.values(Formats), values.format, Formats.Markdown, "format");
  if (!format.ok) return fail(format.reason);
  if (
    format.value === Formats.Benchmark &&
    (values.since !== undefined || values.base !== undefined)
  ) {
    return fail("--format benchmark gives the counts now, so it takes no --since or --base.");
  }
  return succeed({
    mode:
      values.base === undefined
        ? { kind: "trend", since: values.since }
        : { kind: "branch", base: values.base },
    selection: {
      rules: (values.rules ?? []).flatMap(parseList),
      files: values.files ?? [],
    },
    grouping: grouping.value,
    location: values["suppressions-location"] ?? DEFAULT_SUPPRESSIONS_LOCATION,
    format: format.value,
  });
}

const NO_COUNTS: Counts = new Map();

const countsOf = (text: string | undefined, source: string, options: Options): Counts =>
  text === undefined
    ? NO_COUNTS
    : countSuppressions(parseSuppressions(text, source), options.selection, options.grouping);

const currentCounts = (options: Options, context: CommandContext): Counts =>
  countsOf(context.history.readCurrent(options.location), options.location, options);

function burndownOf(options: Options, context: CommandContext): Burndown {
  const { history } = context;
  const { selection, grouping, location } = options;
  const countsAt = (commit: string): Counts =>
    countsOf(history.readAt(commit, location), `${location} at ${commit.slice(0, 7)}`, options);
  const now: Point = { date: context.now().toISOString(), counts: currentCounts(options, context) };

  if (options.mode.kind === "branch") {
    const base = history.mergeBase(options.mode.base);
    return {
      kind: "branch",
      grouping,
      selection,
      base: options.mode.base,
      baseCommit: base.commit,
      comparison: compareCounts(countsAt(base.commit), now.counts),
    };
  }

  const { since } = options.mode;
  const changes = history
    .changes(location, since)
    .map((revision) => ({ date: revision.date, counts: countsAt(revision.commit) }));
  const startedBefore = since === undefined ? undefined : history.lastChangeBefore(location, since);
  const start: Point | undefined =
    since === undefined
      ? changes[0]
      : {
          date: new Date(since).toISOString(),
          counts: startedBefore === undefined ? NO_COUNTS : countsAt(startedBefore.commit),
        };
  const points = [
    ...(start === undefined ? [] : [start]),
    ...(since === undefined ? changes.slice(1) : changes),
    now,
  ];
  const from = points[0] ?? now;
  return {
    kind: "trend",
    grouping,
    selection,
    from: from.date,
    to: now.date,
    comparison: compareCounts(from.counts, now.counts),
    series: sampleTotals(points, SERIES_SAMPLES),
  };
}

const failure = (reason: string): CommandOutcome => ({
  exitCode: 1,
  stdout: "",
  stderr: `eslint-suppression-burndown: ${reason}\n`,
});

export function main(argv: readonly string[], context: CommandContext): CommandOutcome {
  const options = readOptions(argv);
  if (!options.ok) return failure(`${options.reason}\n${usage}`);
  if (options.value === "help") return { exitCode: 0, stdout: `${usage}\n`, stderr: "" };
  const { format } = options.value;
  try {
    const stdout =
      format === Formats.Benchmark
        ? formatBenchmark(currentCounts(options.value, context))
        : (format === Formats.Json ? formatJson : formatMarkdown)(
            burndownOf(options.value, context),
          );
    return { exitCode: 0, stdout, stderr: "" };
  } catch (error) {
    return failure(error instanceof Error ? error.message : String(error));
  }
}
