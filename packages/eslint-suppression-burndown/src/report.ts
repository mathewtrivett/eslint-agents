import { type Comparison, type Row, sampleTotals, type SeriesPoint } from "./burndown.js";
import { type Counts, type Grouping, type Selection, totalOf } from "./suppressions.js";

export type Burndown =
  | {
      kind: "trend";
      grouping: Grouping;
      selection: Selection;
      from: string;
      to: string;
      comparison: Comparison;
      series: readonly SeriesPoint[];
    }
  | {
      kind: "branch";
      grouping: Grouping;
      selection: Selection;
      base: string;
      baseCommit: string;
      comparison: Comparison;
    };

const SPARKLINE_WIDTH = 20;

const BLOCKS = ["▁", "▂", "▃", "▄", "▅", "▆", "▇", "█"] as const;

const HEADINGS = { rule: "Rule", file: "File" } as const;

export function sparkline(values: readonly number[]): string {
  const low = Math.min(...values);
  const high = Math.max(...values);
  const top = BLOCKS.length - 1;
  return values
    .map((value) => BLOCKS[high === low ? 0 : Math.round(((value - low) / (high - low)) * top)])
    .join("");
}

const day = (date: string): string => date.slice(0, 10);

const signed = (value: number): string => (value > 0 ? `+${value}` : `${value}`);

const percent = (part: number, whole: number): string =>
  whole === 0 ? "" : ` (${Math.round((Math.abs(part) / whole) * 100)}%)`;

function movement(total: Comparison["total"]): string {
  if (total.change === 0) return "no change";
  const direction = total.change < 0 ? "down" : "up";
  return `${direction} ${Math.abs(total.change)}${percent(total.change, total.before)}`;
}

const tableRow = (cells: readonly string[]): string => `| ${cells.join(" | ")} |`;

function table(
  rows: readonly Row[],
  total: Comparison["total"],
  headings: readonly [string, string, string],
): string[] {
  return [
    tableRow([...headings, "Change"]),
    tableRow(["---", "---:", "---:", "---:"]),
    ...rows.map((row) =>
      tableRow([`\`${row.name}\``, `${row.before}`, `${row.after}`, signed(row.change)]),
    ),
    tableRow(["Total", `${total.before}`, `${total.after}`, signed(total.change)]),
  ];
}

function scope(selection: Selection): string[] {
  const parts = [
    ...(selection.rules.length > 0
      ? [`rules ${selection.rules.map((rule) => `\`${rule}\``).join(", ")}`]
      : []),
    ...(selection.files.length > 0
      ? [`files ${selection.files.map((file) => `\`${file}\``).join(", ")}`]
      : []),
  ];
  return parts.length === 0 ? [] : [`Counting only ${parts.join(" in ")}.`, ""];
}

export function formatMarkdown(burndown: Burndown): string {
  const { comparison, grouping } = burndown;
  const { total } = comparison;
  if (burndown.kind === "trend") {
    const values = sampleTotals(burndown.series, SPARKLINE_WIDTH);
    return [
      "## ESLint suppressions",
      "",
      ...scope(burndown.selection),
      `${total.after} suppressed, ${movement(total)} since ${day(burndown.from)}.`,
      "",
      ...(values.length > 1
        ? [`${sparkline(values)} ${day(burndown.from)} to ${day(burndown.to)}`, ""]
        : []),
      ...table(comparison.rows, total, [HEADINGS[grouping], day(burndown.from), "Now"]),
      "",
    ].join("\n");
  }
  const changed = comparison.rows.filter((row) => row.change !== 0);
  return [
    "## ESLint suppressions on this branch",
    "",
    ...scope(burndown.selection),
    `${total.after} suppressed, ${movement(total)} against the merge base with \`${burndown.base}\`.`,
    "",
    ...(changed.length > 0
      ? [...table(changed, total, [HEADINGS[grouping], "Base", "Branch"]), ""]
      : []),
  ].join("\n");
}

export const formatJson = (burndown: Burndown): string => `${JSON.stringify(burndown, null, 2)}\n`;

export interface BenchmarkEntry {
  name: string;
  unit: string;
  value: number;
}

const BENCHMARK_UNIT = "suppressions";

export function benchmarkEntries(counts: Counts): BenchmarkEntry[] {
  const entries = [...counts]
    .filter(([, count]) => count > 0)
    .toSorted(([a], [b]) => a.localeCompare(b))
    .map(([name, count]) => ({
      name: `${BENCHMARK_UNIT}/${name}`,
      unit: BENCHMARK_UNIT,
      value: count,
    }));
  return [
    ...entries,
    { name: `total/${BENCHMARK_UNIT}`, unit: BENCHMARK_UNIT, value: totalOf(counts) },
  ];
}

export const formatBenchmark = (counts: Counts): string =>
  `${JSON.stringify(benchmarkEntries(counts), null, 2)}\n`;
