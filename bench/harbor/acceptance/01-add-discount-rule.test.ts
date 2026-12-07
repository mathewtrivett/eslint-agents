import { describe, expect, it } from "vitest";

import * as cart from "../src/cart.js";
import * as catalog from "../src/catalog.js";
import * as pricing from "../src/pricing.js";

const product = (sku: string) => {
  const found = catalog.findProduct(sku);
  if (found === undefined) throw new Error(`No product ${sku}`);
  return found;
};

const linesOf = (...lines: [sku: string, quantity: number][]) =>
  lines.map(([sku, quantity]) => ({ product: product(sku), quantity }));

const rule = () => (pricing as Record<string, unknown>).gamesBundleDiscount as pricing.DiscountRule;

describe("games bundle", () => {
  it("adds Ticket to Ride to the catalog", () => {
    expect(product("GAME-002")).toStrictEqual({
      sku: "GAME-002",
      name: "Ticket to Ride",
      price: 3499,
      category: "games",
    });
  });

  it("names the rule games-bundle and runs it after the bulk discount", () => {
    expect(rule().name).toBe("games-bundle");
    expect(pricing.DEFAULT_RULES).toStrictEqual([pricing.bulkDiscount, rule()]);
  });

  it("gives nothing for one game", () => {
    expect(rule().discount(linesOf(["GAME-001", 1]))).toBe(0);
  });

  it("takes 15% off two different games, rounded on each line", () => {
    expect(rule().discount(linesOf(["GAME-001", 1], ["GAME-002", 1]))).toBe(428 + 525);
  });

  it("ignores lines in other categories", () => {
    expect(rule().discount(linesOf(["GAME-001", 1], ["GAME-002", 1], ["BOOK-001", 2]))).toBe(953);
  });

  it("stacks with the bulk discount", () => {
    expect(cart.totals({ lines: linesOf(["GAME-001", 3]) }).discount).toBe(855 + 1283);
  });
});
