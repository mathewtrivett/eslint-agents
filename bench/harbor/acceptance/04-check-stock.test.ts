import { describe, expect, it } from "vitest";

import * as cart from "../src/cart.js";
import * as catalog from "../src/catalog.js";
import { createInventory } from "../src/inventory.js";

const coffee = () => {
  const found = catalog.findProduct("FOOD-001");
  if (found === undefined) throw new Error("No product FOOD-001");
  return found;
};

const addItem = cart.addItem as unknown as (...args: unknown[]) => cart.Cart;
const OutOfStockError = () =>
  (cart as Record<string, unknown>).OutOfStockError as new (...args: never[]) => Error;
const stock = () => createInventory({ "FOOD-001": 3 });

describe("addItem with stock", () => {
  it("adds exactly the available stock", () => {
    expect(addItem(cart.EMPTY_CART, coffee(), 3, stock()).lines[0]?.quantity).toBe(3);
  });

  it("refuses one more than available", () => {
    let thrown: unknown;
    try {
      addItem(cart.EMPTY_CART, coffee(), 4, stock());
    } catch (error) {
      thrown = error;
    }
    expect(thrown).toBeInstanceOf(OutOfStockError());
    expect(thrown).toMatchObject({ sku: "FOOD-001", available: 3 });
    expect(typeof (thrown as { requested: unknown }).requested).toBe("number");
  });

  it("counts what is already in the cart", () => {
    const inventory = stock();
    const withTwo = addItem(cart.EMPTY_CART, coffee(), 2, inventory);
    expect(() => addItem(withTwo, coffee(), 2, inventory)).toThrow(OutOfStockError());
    expect(withTwo.lines[0]?.quantity).toBe(2);
    expect(addItem(withTwo, coffee(), 1, inventory).lines[0]?.quantity).toBe(3);
  });
});
