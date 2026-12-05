import type { Product } from "./catalog.js";
import type { Cents } from "./money.js";
import { DEFAULT_RULES, totalDiscount, type DiscountRule } from "./pricing.js";

export interface CartLine {
  product: Product;
  quantity: number;
}

export interface Cart {
  lines: readonly CartLine[];
}

export interface CartTotals {
  subtotal: Cents;
  discount: Cents;
  tax: Cents;
  total: Cents;
}

export const EMPTY_CART: Cart = { lines: [] };

const VAT_PERCENT = 20;
const ZERO_RATED_CATEGORIES: ReadonlySet<Product["category"]> = new Set(["books", "food"]);

/**
 * Adds a quantity of a product, merging it into the product's line when the cart already has one.
 */
export function addItem(cart: Cart, product: Product, quantity: number): Cart {
  if (!Number.isInteger(quantity) || quantity <= 0) {
    throw new RangeError(`Quantity must be a positive whole number, got ${quantity}`);
  }
  const existing = cart.lines.find((line) => line.product.sku === product.sku);
  if (existing === undefined) {
    return { lines: [...cart.lines, { product, quantity }] };
  }
  return {
    lines: cart.lines.map((line) =>
      line === existing ? { product, quantity: line.quantity + quantity } : line,
    ),
  };
}

export function removeItem(cart: Cart, sku: string): Cart {
  return { lines: cart.lines.filter((line) => line.product.sku !== sku) };
}

export function subtotal(cart: Cart): Cents {
  return cart.lines.reduce((sum, line) => sum + line.product.price * line.quantity, 0);
}

export function totals(cart: Cart, rules: readonly DiscountRule[] = DEFAULT_RULES): CartTotals {
  const gross = subtotal(cart);
  const discount = totalDiscount(cart.lines, rules);
  const taxable = cart.lines
    .filter((line) => !ZERO_RATED_CATEGORIES.has(line.product.category))
    .reduce((sum, line) => sum + line.product.price * line.quantity, 0);
  const taxableShare = gross === 0 ? 0 : taxable / gross;
  const tax = Math.round(((taxable - discount * taxableShare) * VAT_PERCENT) / 100);
  return { subtotal: gross, discount, tax, total: gross - discount + tax };
}
