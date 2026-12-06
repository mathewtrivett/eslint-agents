import { describe, expect, it } from "vitest";

import { addItem, EMPTY_CART, removeItem, subtotal, totals } from "../src/cart.js";
import { findProduct, type Product } from "../src/catalog.js";

const product = (sku: string): Product => {
  const found = findProduct(sku);
  if (found === undefined) throw new Error(`No product ${sku}`);
  return found;
};

describe("addItem", () => {
  it("merges quantities of the same product into one line", () => {
    const cart = addItem(addItem(EMPTY_CART, product("BOOK-001"), 1), product("BOOK-001"), 2);
    expect(cart.lines).toStrictEqual([{ product: product("BOOK-001"), quantity: 3 }]);
  });

  it("rejects a quantity that is not a positive whole number", () => {
    expect(() => addItem(EMPTY_CART, product("BOOK-001"), 0)).toThrow(RangeError);
    expect(() => addItem(EMPTY_CART, product("BOOK-001"), 1.5)).toThrow(RangeError);
  });
});

describe("removeItem", () => {
  it("removes the product's line", () => {
    const cart = addItem(EMPTY_CART, product("GAME-001"), 1);
    expect(removeItem(cart, "GAME-001")).toStrictEqual(EMPTY_CART);
  });
});

describe("totals", () => {
  it("charges VAT on games only", () => {
    const cart = addItem(addItem(EMPTY_CART, product("GAME-001"), 1), product("BOOK-002"), 1);
    expect(subtotal(cart)).toBe(7349);
    expect(totals(cart)).toStrictEqual({ subtotal: 7349, discount: 0, tax: 570, total: 7919 });
  });

  it("takes 10% off lines of three or more", () => {
    const cart = addItem(EMPTY_CART, product("FOOD-001"), 3);
    expect(totals(cart)).toStrictEqual({ subtotal: 2697, discount: 270, tax: 0, total: 2427 });
  });
});
