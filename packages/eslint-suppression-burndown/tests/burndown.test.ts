import { describe, expect, it } from "vitest";

import { compareCounts, sampleTotals } from "../src/burndown.js";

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
    expect(comparison).toEqual({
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

describe("sampleTotals", () => {
  const point = (date: string, total: number) => ({ date, counts: new Map([["r", total]]) });

  it("samples the latest total at evenly spaced times", () => {
    const totals = sampleTotals(
      [
        point("2026-01-01T00:00:00Z", 10),
        point("2026-01-03T00:00:00Z", 6),
        point("2026-01-05T00:00:00Z", 4),
      ],
      5,
    );
    expect(totals.map((each) => each.total)).toEqual([10, 10, 6, 6, 4]);
    expect(totals[1]?.date).toBe("2026-01-02T00:00:00.000Z");
  });

  it("gives one point when the points span no time", () => {
    expect(sampleTotals([point("2026-01-01T00:00:00Z", 3)], 5)).toEqual([
      { date: "2026-01-01T00:00:00Z", total: 3 },
    ]);
  });

  it("gives nothing for no points", () => {
    expect(sampleTotals([], 5)).toEqual([]);
  });
});
