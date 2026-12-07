import { describe, expect, it } from "vitest";

import * as catalog from "../src/catalog.js";
import { quoteShipping } from "../src/shipping.js";

const product = (sku: string) => {
  const found = catalog.findProduct(sku);
  if (found === undefined) throw new Error(`No product ${sku}`);
  return found;
};

const cartOf = (...lines: [sku: string, quantity: number][]) => ({
  lines: lines.map(([sku, quantity]) => ({ product: product(sku), quantity })),
});

describe("free standard shipping", () => {
  it("charges for six bags of coffee, which come to £48.55 after the bulk discount", () => {
    expect(quoteShipping(cartOf(["FOOD-001", 6]), "standard").cost).toBe(399 + 50 * 5);
  });

  it("stays free from £50 after discounts", () => {
    expect(quoteShipping(cartOf(["BOOK-001", 1], ["FOOD-001", 2]), "standard").cost).toBe(0);
    expect(quoteShipping(cartOf(["BOOK-002", 3]), "standard").cost).toBe(0);
  });
});
