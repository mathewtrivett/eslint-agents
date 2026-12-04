/** An amount of money in the smallest unit of its currency, such as pence. */
export type Cents = number;

export const CURRENCY = "GBP";

/**
 * Formats an amount for display, for example `1250` as `£12.50`.
 */
export function formatCents(amount: Cents): string {
  return new Intl.NumberFormat("en-GB", { style: "currency", currency: CURRENCY }).format(
    amount / 100,
  );
}

export function percentOf(amount: Cents, percent: number): Cents {
  return Math.round((amount * percent) / 100);
}
