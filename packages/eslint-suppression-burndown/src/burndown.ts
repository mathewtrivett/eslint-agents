import { type Counts, totalOf } from "./suppressions.js";

export interface Point {
  date: string;
  commit?: string;
  counts: Counts;
}

export interface Row {
  name: string;
  before: number;
  after: number;
  change: number;
}

export interface Comparison {
  rows: readonly Row[];
  total: Omit<Row, "name">;
}

export interface SeriesPoint {
  date: string;
  commit?: string;
  total: number;
}

export const SortOrders = { Change: "change", Count: "count" } as const;

export type SortOrder = (typeof SortOrders)[keyof typeof SortOrders];

const rowOrders: Record<SortOrder, (a: Row, b: Row) => number> = {
  [SortOrders.Change]: (a, b) =>
    a.change - b.change || b.after - a.after || a.name.localeCompare(b.name),
  [SortOrders.Count]: (a, b) =>
    b.after - a.after || a.change - b.change || a.name.localeCompare(b.name),
};

export function compareCounts(
  before: Counts,
  after: Counts,
  order: SortOrder = SortOrders.Change,
): Comparison {
  const names = [...new Set([...before.keys(), ...after.keys()])];
  const rows = names
    .map((name) => {
      const was = before.get(name) ?? 0;
      const now = after.get(name) ?? 0;
      return { name, before: was, after: now, change: now - was };
    })
    .toSorted(rowOrders[order]);
  const beforeTotal = totalOf(before);
  const afterTotal = totalOf(after);
  return {
    rows,
    total: { before: beforeTotal, after: afterTotal, change: afterTotal - beforeTotal },
  };
}

const timeOf = (date: string): number => Date.parse(date);

export const seriesOf = (points: readonly Point[]): SeriesPoint[] =>
  points.map(({ date, commit, counts }) => ({
    date,
    ...(commit === undefined ? {} : { commit }),
    total: totalOf(counts),
  }));

export function sampleTotals(series: readonly SeriesPoint[], samples: number): number[] {
  const [first] = series;
  const last = series.at(-1);
  if (first === undefined || last === undefined) return [];
  const start = timeOf(first.date);
  const span = timeOf(last.date) - start;
  if (span <= 0 || samples < 2) return [last.total];
  return Array.from({ length: samples }, (_, index) => {
    const time = start + (span * index) / (samples - 1);
    return (series.findLast((point) => timeOf(point.date) <= time) ?? first).total;
  });
}
