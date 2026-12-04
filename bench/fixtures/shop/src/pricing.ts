import type { CartLine } from "./cart.js";
import { percentOf, type Cents } from "./money.js";

export interface DiscountRule {
  name: string;
  /** Returns the discount the rule gives on these lines, or 0 when it does not apply. */
  discount(lines: readonly CartLine[]): Cents;
}

const BULK_QUANTITY = 3;
const BULK_PERCENT = 10;

export const bulkDiscount: DiscountRule = {
  name: "bulk",
  discount: (lines) =>
    lines
      .filter((line) => line.quantity >= BULK_QUANTITY)
      .reduce((sum, line) => sum + percentOf(line.product.price * line.quantity, BULK_PERCENT), 0),
};

export const DEFAULT_RULES: readonly DiscountRule[] = [bulkDiscount];

export function totalDiscount(lines: readonly CartLine[], rules: readonly DiscountRule[]): Cents {
  return rules.reduce((sum, rule) => sum + rule.discount(lines), 0);
}
