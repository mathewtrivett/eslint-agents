import { matches } from "legacy-matcher";

import { PRODUCTS, type Product } from "./catalog.js";

export function productsMatching(pattern: string): Product[] {
  return PRODUCTS.filter((product) => matches(product.sku, pattern));
}
