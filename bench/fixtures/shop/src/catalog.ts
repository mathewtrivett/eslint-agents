import type { Cents } from "./money.js";

export interface Product {
  sku: string;
  name: string;
  /** The price of one unit, before discounts and tax. */
  price: Cents;
  category: "books" | "games" | "food";
}

export const PRODUCTS: readonly Product[] = [
  { sku: "BOOK-001", name: "The Pragmatic Programmer", price: 3999, category: "books" },
  { sku: "BOOK-002", name: "Refactoring", price: 4499, category: "books" },
  { sku: "GAME-001", name: "Carcassonne", price: 2850, category: "games" },
  { sku: "FOOD-001", name: "Coffee beans", price: 899, category: "food" },
];

export function findProduct(sku: string): Product | undefined {
  return PRODUCTS.find((product) => product.sku === sku);
}
