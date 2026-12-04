import { sumCounts } from "./counts.js";
import { EMPTY_TALLY, type CommentTally, type Tallies } from "./tally.js";

export const Metrics = {
  Comments: "comments",
  Lines: "lines",
  Tokens: "tokens",
} as const;

export type Metric = (typeof Metrics)[keyof typeof Metrics];

const METRICS: readonly Metric[] = Object.values(Metrics);

export type Measures = Record<Metric, number>;

export interface ReportRow {
  category: string;
  a: Measures;
  b: Measures;
}

export interface ReportOptions {
  charactersPerToken: number;
  totalLabel: string;
}

export const DEFAULT_REPORT_OPTIONS: ReportOptions = {
  charactersPerToken: 4,
  totalLabel: "total",
};

export interface RunLabels {
  a: string;
  b: string;
}

const measure = (tally: CommentTally, options: ReportOptions): Measures => ({
  comments: tally.comments,
  lines: tally.lines,
  tokens: Math.round(tally.characters / options.charactersPerToken),
});

const NO_MEASURES: Measures = { comments: 0, lines: 0, tokens: 0 };

const sumMeasures = (measures: readonly Measures[]): Measures =>
  sumCounts(METRICS, NO_MEASURES, measures);

export function compareTallies(
  a: Tallies,
  b: Tallies,
  options: ReportOptions = DEFAULT_REPORT_OPTIONS,
): ReportRow[] {
  const categories = [...new Set([...a.keys(), ...b.keys()])];
  const rows = categories.map((category) => ({
    category,
    a: measure(a.get(category) ?? EMPTY_TALLY, options),
    b: measure(b.get(category) ?? EMPTY_TALLY, options),
  }));
  const total = {
    category: options.totalLabel,
    a: sumMeasures(rows.map((row) => row.a)),
    b: sumMeasures(rows.map((row) => row.b)),
  };
  return [...rows, total];
}

const delta = (row: ReportRow, metric: Metric): number => row.b[metric] - row.a[metric];

const signed = (value: number): string => (value > 0 ? `+${value}` : `${value}`);

const capitalise = (word: string): string => word.charAt(0).toUpperCase() + word.slice(1);

const tableRow = (cells: readonly string[]): string => `| ${cells.join(" | ")} |`;

export function formatMarkdown(rows: readonly ReportRow[], labels: RunLabels): string {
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
        `${row.a[metric]}`,
        `${row.b[metric]}`,
        signed(delta(row, metric)),
      ]),
    ]),
  );
  return [
    `A: \`${labels.a}\``,
    "",
    `B: \`${labels.b}\``,
    "",
    tableRow(header),
    tableRow(alignment),
    ...body,
    "",
  ].join("\n");
}

export function formatCsv(rows: readonly ReportRow[]): string {
  const header = [
    "category",
    ...METRICS.flatMap((metric) => [`${metric}_a`, `${metric}_b`, `${metric}_delta`]),
  ];
  const body = rows.map((row) =>
    [
      row.category,
      ...METRICS.flatMap((metric) => [row.a[metric], row.b[metric], delta(row, metric)]),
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
  const categories = [...tallies].map(([category, tally]) => ({
    category,
    measures: measure(tally, options),
  }));
  const total = sumMeasures(categories.map(({ measures }) => measures));
  return [
    ...categories.map(({ category, measures }) => ({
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
