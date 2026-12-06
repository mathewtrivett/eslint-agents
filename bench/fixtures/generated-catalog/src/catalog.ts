import type { Cents } from "./money.js";
import { PRODUCTS } from "./generated/products.js";

export { PRODUCTS };

export interface Product {
  sku: string;
  name: string;
  /** The price of one unit, before discounts and tax. */
  price: Cents;
  category: "books" | "games" | "food";
}

export function findProduct(sku: string): Product | undefined {
  return PRODUCTS.find((product) => product.sku === sku);
}
