import { describe, expect, it } from "vitest";

import { addCounts, sumCounts } from "../src/counts.js";

const KEYS = ["comments", "lines"] as const;

describe("addCounts", () => {
  it("adds each key", () => {
    expect(addCounts(KEYS, { comments: 1, lines: 2 }, { comments: 3, lines: 4 })).toStrictEqual({
      comments: 4,
      lines: 6,
    });
  });
});

describe("sumCounts", () => {
  it("sums every record from zero", () => {
    const zero = { comments: 0, lines: 0 };
    expect(sumCounts(KEYS, zero, [])).toStrictEqual(zero);
    expect(
      sumCounts(KEYS, zero, [
        { comments: 1, lines: 1 },
        { comments: 2, lines: 5 },
      ]),
    ).toStrictEqual({ comments: 3, lines: 6 });
  });
});
