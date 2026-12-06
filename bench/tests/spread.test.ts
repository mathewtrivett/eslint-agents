import { describe, expect, it } from "vitest";

import { spreadOf } from "../src/spread.js";

describe("spreadOf", () => {
  it("gives the one value as median, lowest and highest", () => {
    expect(spreadOf([4])).toStrictEqual({ median: 4, min: 4, max: 4 });
  });

  it("gives the middle value of an odd count, whatever the order", () => {
    expect(spreadOf([9, 1, 4])).toStrictEqual({ median: 4, min: 1, max: 9 });
  });

  it("gives the mean of the two middle values of an even count", () => {
    expect(spreadOf([1, 2, 5, 10])).toStrictEqual({ median: 3.5, min: 1, max: 10 });
  });

  it("rejects no values", () => {
    expect(() => spreadOf([])).toThrow(RangeError);
  });
});
