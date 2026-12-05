import { sumCounts } from "./counts.js";
import { spreadOf, type Spread } from "./spread.js";
import type { CommentTally, Tallies } from "./tally.js";

export const Metrics = {
  Comments: "comments",
  Lines: "lines",
  Tokens: "tokens",
} as const;

export type Metric = (typeof Metrics)[keyof typeof Metrics];

const METRICS: readonly Metric[] = Object.values(Metrics);

export type Measures = Record<Metric, number>;

export type Spreads = Record<Metric, Spread>;

export interface ReportRow {
  category: string;
  a: Spreads;
  b: Spreads;
}

export interface ReportOptions {
  charactersPerToken: number;
  totalLabel: string;
}

export const DEFAULT_REPORT_OPTIONS: ReportOptions = {
  charactersPerToken: 4,
  totalLabel: "total",
};

export interface ReportLabels {
  a: readonly string[];
  b: readonly string[];
  baseline: string | undefined;
}

const byMetric = <Value>(valueOf: (metric: Metric) => Value): Record<Metric, Value> => ({
  [Metrics.Comments]: valueOf(Metrics.Comments),
  [Metrics.Lines]: valueOf(Metrics.Lines),
  [Metrics.Tokens]: valueOf(Metrics.Tokens),
});

const measure = (tally: CommentTally, options: ReportOptions): Measures => ({
  comments: tally.comments,
  lines: tally.lines,
  tokens: Math.round(tally.characters / options.charactersPerToken),
});

const NO_MEASURES: Measures = { comments: 0, lines: 0, tokens: 0 };

const sumMeasures = (measures: readonly Measures[]): Measures =>
  sumCounts(METRICS, NO_MEASURES, measures);

export function measureRun(
  tallies: Tallies,
  options: ReportOptions = DEFAULT_REPORT_OPTIONS,
): Map<string, Measures> {
  const categories = [...tallies].map(([category, tally]): [string, Measures] => [
    category,
    measure(tally, options),
  ]);
  const total = sumMeasures(categories.map(([, measures]) => measures));
  return new Map([...categories, [options.totalLabel, total]]);
}

const spreadsOf = (runs: readonly ReadonlyMap<string, Measures>[], category: string): Spreads =>
  byMetric((metric) => spreadOf(runs.map((run) => (run.get(category) ?? NO_MEASURES)[metric])));

export function compareRuns(
  a: readonly Tallies[],
  b: readonly Tallies[],
  options: ReportOptions = DEFAULT_REPORT_OPTIONS,
): ReportRow[] {
  const runsA = a.map((tallies) => measureRun(tallies, options));
  const runsB = b.map((tallies) => measureRun(tallies, options));
  const measured = new Set([...runsA, ...runsB].flatMap((run) => [...run.keys()]));
  const categories = [
    ...[...measured].filter((category) => category !== options.totalLabel),
    options.totalLabel,
  ];
  return categories.map((category) => ({
    category,
    a: spreadsOf(runsA, category),
    b: spreadsOf(runsB, category),
  }));
}

const delta = (row: ReportRow, metric: Metric): number =>
  row.b[metric].median - row.a[metric].median;

const signed = (value: number): string => (value > 0 ? `+${value}` : `${value}`);

const capitalise = (word: string): string => word.charAt(0).toUpperCase() + word.slice(1);

const tableRow = (cells: readonly string[]): string => `| ${cells.join(" | ")} |`;

const cell = (spread: Spread, runs: number): string =>
  runs === 1 ? `${spread.median}` : `${spread.median} (${spread.min}–${spread.max})`;

const runsLine = (side: string, directories: readonly string[]): string =>
  `${side}, ${directories.length} ${directories.length === 1 ? "run" : "runs"}: ${directories.map((directory) => `\`${directory}\``).join(", ")}`;

const baselineLines = (baseline: string | undefined): string[] =>
  baseline === undefined
    ? []
    : [`Each run counts only the comments it added over \`${baseline}\`.`, ""];

export function formatMarkdown(rows: readonly ReportRow[], labels: ReportLabels): string {
  const header = [
    "Category",
    ...METRICS.flatMap((metric) => {
      const name = capitalise(metric);
      return [`${name} A`, `${name} B`, `${name} delta`];
    }),
  ];
  const alignment = ["---", ...METRICS.flatMap(() => ["---:", "---:", "---:"])];
  const body = rows.map((row) =>
    tableRow([
      row.category,
      ...METRICS.flatMap((metric) => [
        cell(row.a[metric], labels.a.length),
        cell(row.b[metric], labels.b.length),
        signed(delta(row, metric)),
      ]),
    ]),
  );
  const ranges =
    labels.a.length > 1 || labels.b.length > 1
      ? ["Each cell is the median over the runs, with the lowest and highest in brackets.", ""]
      : [];
  return [
    runsLine("A", labels.a),
    "",
    runsLine("B", labels.b),
    "",
    ...baselineLines(labels.baseline),
    ...ranges,
    tableRow(header),
    tableRow(alignment),
    ...body,
    "",
  ].join("\n");
}

const SPREAD_KEYS: readonly (keyof Spread)[] = ["median", "min", "max"];

export function formatCsv(rows: readonly ReportRow[]): string {
  const header = [
    "category",
    ...METRICS.flatMap((metric) => [
      ...SPREAD_KEYS.map((key) => `${metric}_a_${key}`),
      ...SPREAD_KEYS.map((key) => `${metric}_b_${key}`),
      `${metric}_delta`,
    ]),
  ];
  const body = rows.map((row) =>
    [
      row.category,
      ...METRICS.flatMap((metric) => [
        ...SPREAD_KEYS.map((key) => row.a[metric][key]),
        ...SPREAD_KEYS.map((key) => row.b[metric][key]),
        delta(row, metric),
      ]),
    ].join(","),
  );
  return [header.join(","), ...body, ""].join("\n");
}

export interface BenchmarkEntry {
  name: string;
  unit: Metric;
  value: number;
}

export function benchmarkEntries(
  tallies: Tallies,
  options: ReportOptions = DEFAULT_REPORT_OPTIONS,
): BenchmarkEntry[] {
  const run = measureRun(tallies, options);
  const total = run.get(options.totalLabel) ?? NO_MEASURES;
  const categories = [...run].filter(([category]) => category !== options.totalLabel);
  return [
    ...categories.map(([category, measures]) => ({
      name: `${Metrics.Comments}/${category}`,
      unit: Metrics.Comments,
      value: measures.comments,
    })),
    ...METRICS.map((metric) => ({
      name: `${options.totalLabel}/${metric}`,
      unit: metric,
      value: total[metric],
    })),
  ];
}

export const formatBenchmarkJson = (entries: readonly BenchmarkEntry[]): string =>
  `${JSON.stringify(entries, null, 2)}\n`;
