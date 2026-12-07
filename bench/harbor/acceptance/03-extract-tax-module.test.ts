import { describe, expect, it } from "vitest";

import * as cart from "../src/cart.js";
import * as catalog from "../src/catalog.js";
import * as tax from "../src/tax.js";

const product = (sku: string) => {
  const found = catalog.findProduct(sku);
  if (found === undefined) throw new Error(`No product ${sku}`);
  return found;
};

const linesOf = (...lines: [sku: string, quantity: number][]) =>
  lines.map(([sku, quantity]) => ({ product: product(sku), quantity }));

const taxBefore = (lines: readonly cart.CartLine[], discount: number) => {
  const gross = lines.reduce((sum, line) => sum + line.product.price * line.quantity, 0);
  const taxable = lines
    .filter((line) => line.product.category === "games")
    .reduce((sum, line) => sum + line.product.price * line.quantity, 0);
  const taxableShare = gross === 0 ? 0 : taxable / gross;
  return Math.round(((taxable - discount * taxableShare) * 20) / 100);
};

const carts = [
  linesOf(),
  linesOf(["BOOK-001", 2], ["FOOD-001", 1]),
  linesOf(["GAME-001", 2]),
  linesOf(["GAME-001", 3], ["BOOK-002", 1], ["FOOD-001", 4]),
];

describe("tax module", () => {
  it("moves the rate and zero-rated categories", () => {
    expect(tax.VAT_PERCENT).toBe(20);
    expect([...tax.ZERO_RATED_CATEGORIES].sort()).toStrictEqual(["books", "food"]);
  });

  it.each(carts.map((lines, index) => [index, lines] as const))(
    "computes the same tax for cart %i",
    (_, lines) => {
      for (const discount of [0, 500]) {
        expect(tax.calculateTax(lines, discount)).toBe(taxBefore(lines, discount));
      }
    },
  );

  it.each(carts.map((lines, index) => [index, lines] as const))(
    "leaves totals unchanged for cart %i",
    (_, lines) => {
      const result = cart.totals({ lines });
      expect(result.tax).toBe(taxBefore(lines, result.discount));
      expect(result.total).toBe(result.subtotal - result.discount + result.tax);
    },
  );
});
