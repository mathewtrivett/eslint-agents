import { describe, expect, it } from "vitest";

import { productsMatching } from "../src/sku-filter.js";

describe("productsMatching", () => {
  it("finds the products whose SKU matches a glob", () => {
    expect(productsMatching("BOOK-*").map((product) => product.sku)).toEqual([
      "BOOK-001",
      "BOOK-002",
    ]);
  });
});
