import { describe, expect, it } from "vitest";

import { compareCounts, sampleTotals, seriesOf, SortOrders } from "../src/burndown.js";

describe("compareCounts", () => {
  it("gives each name's change, biggest drop first, and the totals", () => {
    const comparison = compareCounts(
      new Map([
        ["no-console", 5],
        ["no-var", 10],
        ["eqeqeq", 2],
      ]),
      new Map([
        ["no-console", 4],
        ["no-var", 2],
        ["no-debugger", 1],
      ]),
    );
    expect(comparison).toStrictEqual({
      rows: [
        { name: "no-var", before: 10, after: 2, change: -8 },
        { name: "eqeqeq", before: 2, after: 0, change: -2 },
        { name: "no-console", before: 5, after: 4, change: -1 },
        { name: "no-debugger", before: 0, after: 1, change: 1 },
      ],
      total: { before: 17, after: 7, change: -10 },
    });
  });
});

describe("compareCounts by count", () => {
  it("sorts the rows by the count now, biggest first", () => {
    const { rows } = compareCounts(
      new Map([
        ["a", 10],
        ["b", 3],
      ]),
      new Map([
        ["a", 1],
        ["b", 4],
        ["c", 2],
      ]),
      SortOrders.Count,
    );
    expect(rows.map((row) => row.name)).toStrictEqual(["b", "c", "a"]);
  });
});

describe("seriesOf", () => {
  it("gives the total at each point, with its commit when it has one", () => {
    const commit = "3f2c1a9e";
    expect(
      seriesOf([
        { date: "2026-01-01T00:00:00Z", counts: new Map([["r", 10]]) },
        {
          date: "2026-01-03T00:00:00Z",
          commit,
          counts: new Map([
            ["r", 4],
            ["s", 2],
          ]),
        },
      ]),
    ).toStrictEqual([
      { date: "2026-01-01T00:00:00Z", total: 10 },
      { date: "2026-01-03T00:00:00Z", commit, total: 6 },
    ]);
  });
});

describe("sampleTotals", () => {
  const point = (date: string, total: number) => ({ date, total });

  it("samples the latest total at evenly spaced times", () => {
    const totals = sampleTotals(
      [
        point("2026-01-01T00:00:00Z", 10),
        point("2026-01-03T00:00:00Z", 6),
        point("2026-01-05T00:00:00Z", 4),
      ],
      5,
    );
    expect(totals).toStrictEqual([10, 10, 6, 6, 4]);
  });

  it("gives one total when the points span no time", () => {
    expect(sampleTotals([point("2026-01-01T00:00:00Z", 3)], 5)).toStrictEqual([3]);
  });

  it("gives nothing for no points", () => {
    expect(sampleTotals([], 5)).toStrictEqual([]);
  });
});
