import { describe, expect, it } from "vitest";

import { EMPTY_CART, type Cart } from "../src/cart.js";
import { findProduct, type Product } from "../src/catalog.js";
import { quoteAll, quoteShipping } from "../src/shipping.js";

const product = (sku: string): Product => {
  const found = findProduct(sku);
  if (found === undefined) throw new Error(`No product ${sku}`);
  return found;
};

const cartOf = (...lines: [sku: string, quantity: number][]): Cart => ({
  lines: lines.map(([sku, quantity]) => ({ product: product(sku), quantity })),
});

describe("quoteShipping", () => {
  it("charges nothing for an empty cart", () => {
    expect(quoteShipping(EMPTY_CART, "express")).toStrictEqual({ method: "express", cost: 0 });
  });

  it("charges the first unit, then each extra unit", () => {
    expect(quoteShipping(cartOf(["FOOD-001", 3]), "standard").cost).toBe(499);
    expect(quoteShipping(cartOf(["FOOD-001", 3]), "express").cost).toBe(1099);
  });

  it("makes standard shipping free from £50", () => {
    expect(quoteShipping(cartOf(["BOOK-001", 1], ["FOOD-001", 2]), "standard").cost).toBe(0);
  });

  it("never makes express shipping free", () => {
    expect(quoteShipping(cartOf(["BOOK-002", 2]), "express").cost).toBe(999);
  });
});

describe("quoteAll", () => {
  it("quotes every method", () => {
    expect(quoteAll(cartOf(["GAME-001", 1]))).toStrictEqual([
      { method: "standard", cost: 399 },
      { method: "express", cost: 899 },
    ]);
  });
});
