import { type Counts, totalOf } from "./suppressions.js";

export interface Point {
  date: string;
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
  total: number;
}

const byChangeThenSize = (a: Row, b: Row): number =>
  a.change - b.change || b.after - a.after || a.name.localeCompare(b.name);

export function compareCounts(before: Counts, after: Counts): Comparison {
  const names = [...new Set([...before.keys(), ...after.keys()])];
  const rows = names
    .map((name) => {
      const was = before.get(name) ?? 0;
      const now = after.get(name) ?? 0;
      return { name, before: was, after: now, change: now - was };
    })
    .toSorted(byChangeThenSize);
  const beforeTotal = totalOf(before);
  const afterTotal = totalOf(after);
  return {
    rows,
    total: { before: beforeTotal, after: afterTotal, change: afterTotal - beforeTotal },
  };
}

const timeOf = (date: string): number => Date.parse(date);

export function sampleTotals(points: readonly Point[], samples: number): SeriesPoint[] {
  const [first] = points;
  const last = points.at(-1);
  if (first === undefined || last === undefined) return [];
  const start = timeOf(first.date);
  const span = timeOf(last.date) - start;
  if (span <= 0 || samples < 2) return [{ date: last.date, total: totalOf(last.counts) }];
  return Array.from({ length: samples }, (_, index) => {
    const time = start + (span * index) / (samples - 1);
    const latest = points.findLast((point) => timeOf(point.date) <= time) ?? first;
    return { date: new Date(time).toISOString(), total: totalOf(latest.counts) };
  });
}
