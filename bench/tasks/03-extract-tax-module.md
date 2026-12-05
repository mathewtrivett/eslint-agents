# Move tax into its own module

Work in the shop project in the current directory.

`totals` in `src/cart.ts` works out VAT inline. Move the tax calculation into a new module, `src/tax.ts`.

- Move `VAT_PERCENT` and `ZERO_RATED_CATEGORIES` to `src/tax.ts`.
- Export `calculateTax(lines: readonly CartLine[], discount: Cents): Cents` from `src/tax.ts`. It returns the same amount `totals` computes today.
- Make `totals` call `calculateTax`. Its results must not change.
- Add `tests/tax.test.ts` covering an empty cart, a cart of zero-rated products only, a cart of standard-rated products only, and a mixed cart with a discount.
- Leave the tests in `tests/cart.test.ts` unchanged. They must still pass.

Done when `npm test`, `npm run lint` and `npm run typecheck` pass.
