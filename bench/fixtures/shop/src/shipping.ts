import { subtotal, type Cart } from "./cart.js";
import type { Cents } from "./money.js";

export const ShippingMethods = {
  Standard: "standard",
  Express: "express",
} as const;

export type ShippingMethod = (typeof ShippingMethods)[keyof typeof ShippingMethods];

export interface ShippingRate {
  firstUnit: Cents;
  eachExtraUnit: Cents;
}

export const RATES: Readonly<Record<ShippingMethod, ShippingRate>> = {
  standard: { firstUnit: 399, eachExtraUnit: 50 },
  express: { firstUnit: 899, eachExtraUnit: 100 },
};

/** Standard shipping is free on orders of at least this much. */
export const FREE_STANDARD_SHIPPING_FROM: Cents = 5000;

export interface ShippingQuote {
  method: ShippingMethod;
  cost: Cents;
}

const unitsIn = (cart: Cart): number => cart.lines.reduce((sum, line) => sum + line.quantity, 0);

export function quoteShipping(cart: Cart, method: ShippingMethod): ShippingQuote {
  const units = unitsIn(cart);
  if (units === 0) return { method, cost: 0 };
  if (method === ShippingMethods.Standard && subtotal(cart) >= FREE_STANDARD_SHIPPING_FROM) {
    return { method, cost: 0 };
  }
  const rate = RATES[method];
  return { method, cost: rate.firstUnit + rate.eachExtraUnit * (units - 1) };
}

export function quoteAll(cart: Cart): ShippingQuote[] {
  return Object.values(ShippingMethods).map((method) => quoteShipping(cart, method));
}
